// WebGL2 渲染器：阴影 → 体素场景+2D 美术层（HDR）→ 合成（扭曲/色散/残影）→ 终处理（泛光/光束/调色）
class Renderer {
    constructor(canvas) {
        const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });
        if (!gl) throw new Error('需要 WebGL2');
        this.RW = Math.round(W * PX); this.RH = Math.round(H * PX);
        canvas.width = this.RW; canvas.height = this.RH;
        this.hdr = !!gl.getExtension('EXT_color_buffer_float');
        gl.getExtension('OES_texture_float_linear');
        this.progs = {
            voxel: compileProgram(gl, GLSL.voxelVS, GLSL.voxelFS), shadow: compileProgram(gl, GLSL.shadowVS, GLSL.shadowFS),
            sky: compileProgram(gl, GLSL.quadVS, GLSL.skyFS), compose: compileProgram(gl, GLSL.quadVS, GLSL.composeFS),
            final: compileProgram(gl, GLSL.quadVS, GLSL.finalFS), art: compileProgram(gl, GLSL.quadVS, GLSL.artFS),
        };
        this.initGeometry(); this.initTargets();
        this.artTex = [this.makeTex(), this.makeTex()];
        this.insts = WORLD.items; this.data = new Float32Array(this.insts.length * 12);
        this.instBuf = gl.createBuffer(); this.bindInstances();
        this.cur = 0;
    }

    makeTex() {
        const gl = this.gl, t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return t;
    }

    colorTarget() {
        const gl = this.gl, tex = this.makeTex();
        gl.texImage2D(gl.TEXTURE_2D, 0, this.hdr ? gl.RGBA16F : gl.RGBA8, this.RW, this.RH, 0, gl.RGBA, this.hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
        const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        const rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, this.RW, this.RH);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
        return { tex, fb };
    }

    initTargets() {
        const gl = this.gl;
        this.scene = this.colorTarget(); this.ping = [this.colorTarget(), this.colorTarget()];
        this.SM = 2048;
        this.shadowTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.shadowTex);
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, this.SM, this.SM);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        this.shadowFB = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFB);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shadowTex, 0);
        gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    initGeometry() {
        const gl = this.gl, F = [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]], v = [], ix = [];
        F.forEach((n, f) => {
            const u = Math.abs(n[1]) ? [1, 0, 0] : [0, 1, 0], w = V3.cross(n, u);
            [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => {
                v.push(n[0] * .5 + u[0] * a * .5 + w[0] * b * .5, n[1] * .5 + u[1] * a * .5 + w[1] * b * .5, n[2] * .5 + u[2] * a * .5 + w[2] * b * .5,
                    n[0], n[1], n[2], (a + 1) / 2, (b + 1) / 2);
            });
            ix.push(f * 4, f * 4 + 1, f * 4 + 2, f * 4, f * 4 + 2, f * 4 + 3);
        });
        this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
        const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
        gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12);
        gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24);
        const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
        this.quad = gl.createVertexArray(); gl.bindVertexArray(this.quad);
        const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    }

    bindInstances() {
        const gl = this.gl; gl.bindVertexArray(this.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.instBuf); gl.bufferData(gl.ARRAY_BUFFER, this.data, gl.DYNAMIC_DRAW);
        for (const loc of [3, 4, 5, 6]) { gl.enableVertexAttribArray(loc); gl.vertexAttribDivisor(loc, 1); }
        this.instBase(0);
    }

    instBase(first) {
        const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.instBuf);
        [[3, 0], [4, 3], [5, 6], [6, 9]].forEach(([loc, off]) => gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 48, first * 48 + off * 4));
    }

    // 逐方块写入实例数据。fn(item) 返回 {p:[x,y,z], yaw, roll, glow}
    uploadInstances(fn) {
        const d = this.data;
        this.insts.forEach((it, i) => {
            const o = fn(it), b = i * 12;
            d[b] = o.p[0]; d[b + 1] = o.p[1]; d[b + 2] = o.p[2]; d[b + 3] = it.s[0]; d[b + 4] = it.s[1]; d[b + 5] = it.s[2];
            d[b + 6] = it.c[0]; d[b + 7] = it.c[1]; d[b + 8] = it.c[2]; d[b + 9] = o.yaw || 0; d[b + 10] = o.roll || 0; d[b + 11] = o.glow || 0;
        });
        const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.instBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d);
    }

    uploadArt(i, canvas) {
        const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.artTex[i]);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    }

    draw(f) {
        const gl = this.gl, P = this.progs, env = f.env, cam = f.cam, RW = this.RW, RH = this.RH;
        const asp = W / H, view = M4.look(cam.eye, cam.target, [0, 1, 0]), proj = M4.persp(cam.fov, asp, .5, 260), vp = M4.mul(proj, view);
        this.vp = vp;
        const ld = V3.norm(env.ldir), up = Math.abs(ld[1]) > .97 ? [0, 0, 1] : [0, 1, 0];
        const lc = [0, 5, 0], le = [lc[0] + ld[0] * 80, lc[1] + ld[1] * 80, lc[2] + ld[2] * 80];
        const lvp = M4.mul(M4.ortho(46, 46, 1, 170), M4.look(le, lc, up));
        gl.bindVertexArray(this.vao);
        if (f.sceneVis > .001) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFB); gl.viewport(0, 0, this.SM, this.SM);
            gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.colorMask(false, false, false, false);
            gl.useProgram(P.shadow.p); gl.uniformMatrix4fv(P.shadow.u.uLVP, false, lvp);
            gl.drawElementsInstanced(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0, this.insts.length - f.cloudCount);
            gl.colorMask(true, true, true, true);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene.fb); gl.viewport(0, 0, RW, RH);
        gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        if (f.sceneVis > .001) {
            gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(this.quad);
            const f3 = V3.norm(V3.sub(cam.target, cam.eye)), r3 = V3.norm(V3.cross(f3, [0, 1, 0])), u3 = V3.cross(r3, f3);
            let s = P.sky, su = s.u; gl.useProgram(s.p);
            gl.uniform3fv(su.uR, r3); gl.uniform3fv(su.uU, u3); gl.uniform3fv(su.uF, f3);
            gl.uniform3fv(su.uSun, env.sun); gl.uniform3fv(su.uMoon, env.moon); gl.uniform3fv(su.uTop, env.top); gl.uniform3fv(su.uBot, env.bot);
            gl.uniform3fv(su.uSunCol, env.sunCol); gl.uniform1f(su.uTanY, Math.tan(cam.fov / 2)); gl.uniform1f(su.uAsp, asp); gl.uniform1f(su.uNight, env.night);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
            gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(this.vao);
            s = P.voxel; su = s.u; gl.useProgram(s.p);
            gl.uniformMatrix4fv(su.uVP, false, vp); gl.uniformMatrix4fv(su.uLVP, false, lvp);
            gl.uniform3fv(su.uLDir, ld); gl.uniform3fv(su.uLCol, env.lcol); gl.uniform3fv(su.uAmb, env.amb);
            gl.uniform3fv(su.uFog, env.bot); gl.uniform3fv(su.uCam, cam.eye); gl.uniform1f(su.uFogK, env.fogK);
            gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.shadowTex); gl.uniform1i(su.uShadow, 0);
            const n = this.insts.length - f.cloudCount;
            gl.uniform1f(su.uCloud, 0); gl.drawElementsInstanced(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0, n);
            gl.uniform1f(su.uCloud, 1); this.instBase(n);
            gl.drawElementsInstanced(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0, f.cloudCount); this.instBase(0);
        }
        gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(this.quad); gl.enable(gl.BLEND);
        for (let i = 0; i < 2; i++) {
            const a = f.art[i]; if (!a || a.alpha < .002) continue;
            gl.blendFunc(gl.ONE, i ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
            gl.useProgram(P.art.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.artTex[i]);
            gl.uniform1i(P.art.u.uTex, 0); gl.uniform1f(P.art.u.uGain, a.gain); gl.uniform1f(P.art.u.uAlpha, a.alpha);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
        gl.disable(gl.BLEND);
        const nxt = 1 - this.cur, tgt = this.ping[nxt], prv = this.ping[this.cur], q = f.post;
        gl.bindFramebuffer(gl.FRAMEBUFFER, tgt.fb); gl.useProgram(P.compose.p);
        const cu = P.compose.u;
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.scene.tex); gl.uniform1i(cu.uScene, 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, prv.tex); gl.uniform1i(cu.uPrev, 1);
        gl.uniform1f(cu.uAsp, asp); gl.uniform1f(cu.uTime, f.time); gl.uniform1f(cu.uCA, q.ca); gl.uniform1f(cu.uBlur, q.blur);
        gl.uniform1f(cu.uTear, q.tear); gl.uniform1f(cu.uTrail, q.trail); gl.uniform1f(cu.uTrailZoom, q.trailZoom);
        gl.uniform1f(cu.uRipR, q.ripR); gl.uniform1f(cu.uRipA, q.ripA); gl.uniform1f(cu.uWarp, q.warp);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, RW, RH); gl.useProgram(P.final.p);
        const fu = P.final.u;
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tgt.tex); gl.uniform1i(fu.uC, 0);
        const sp = M4.project(vp, [env.sun[0] * 200 + cam.eye[0], env.sun[1] * 200 + cam.eye[1], env.sun[2] * 200 + cam.eye[2]]);
        const sunUV = q.sunUV || (sp ? [sp[0] / W, 1 - sp[1] / H] : [.5, .5]);
        gl.uniform2f(fu.uRes, RW, RH); gl.uniform2fv(fu.uSun, sunUV);
        gl.uniform1f(fu.uAsp, asp); gl.uniform1f(fu.uTime, f.time); gl.uniform1f(fu.uBloom, q.bloom); gl.uniform1f(fu.uShaft, q.shaft);
        gl.uniform1f(fu.uDesat, q.desat); gl.uniform1f(fu.uTintAmt, q.tintAmt); gl.uniform3fv(fu.uTint, q.tint);
        gl.uniform1f(fu.uVig, q.vig); gl.uniform1f(fu.uGrain, q.grain); gl.uniform1f(fu.uScan, q.scan);
        gl.uniform1f(fu.uFlash, q.flash); gl.uniform3fv(fu.uFlashCol, q.flashCol); gl.uniform1f(fu.uExposure, q.exposure);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        this.cur = nxt;
    }
}

GLSL.artFS = `#version 300 es
precision highp float; in vec2 vUV; out vec4 o; uniform sampler2D uTex; uniform float uGain, uAlpha;
void main(){ vec4 c = texture(uTex, vec2(vUV.x, 1. - vUV.y)); o = vec4(c.rgb * uGain, c.a) * uAlpha; }`;
