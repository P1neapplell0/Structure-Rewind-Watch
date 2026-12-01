#version 150
uniform sampler2D Scene, Depth, Atlas;
uniform mat4 ViewProjection, InverseVP;
uniform vec3 EyeOffset, LightDirection;
uniform vec2 Resolution;
// t, hand angle (radians), time since lock, time since opening
uniform vec4 Clock;
// aperture (design pixels), success, release back to player, time since finish
uniform vec4 Phase;
in vec2 uv;
out vec4 frag;
const float PI = 3.14159265;
const vec3 gold = vec3(1., .84, .55);
float hash(float n) { return fract(sin(n * 127.1 + 311.7) * 43758.5453); }
float cubic(float x) {
    x = clamp(x,0.,1.);
    return x < .5 ? 4.*x*x*x : 1.-pow(2.-2.*x,3.)*.5;
}
vec2 rotate(vec2 p, float a) { float c=cos(a), s=sin(a); return vec2(c*p.x+s*p.y,-s*p.x+c*p.y); }
vec4 tile(int id, vec2 p) {
    if (max(abs(p.x),abs(p.y)) >= 255.) return vec4(0.);
    vec2 origin = vec2(id % 4, id / 4);
    return texture(Atlas,(origin+.5+p/512.)*.25);
}
void layer(inout vec3 col, vec4 ink, float alpha) { col=mix(col,ink.rgb,alpha*ink.a); }

vec3 landscape(float t, float opened, bool ok) {
    vec3 col=texture(Scene,uv).rgb;
    float depth=texture(Depth,uv).r;
    if (depth >= .99999) return col;
    vec4 rel=InverseVP*vec4(uv*2.-1., depth*2.-1., 1.);
    vec3 pos=rel.xyz/rel.w;
    // March toward the moving sun in screen space so nearby ledges cast sweeping shadows.
    float shade=0.;
    if (t<5.) {
        for(int i=1;i<=10;i++) {
            float dist=float(i*i)*.12;
            vec4 clip=ViewProjection*vec4(pos+LightDirection*dist,1.);
            vec3 q=clip.xyz/clip.w*.5+.5;
            if(clip.w<=0. || any(lessThan(q.xy,vec2(0.))) || any(greaterThan(q.xy,vec2(1.)))) break;
            float hit=texture(Depth,q.xy).r;
            vec4 stone=InverseVP*vec4(q.xy*2.-1.,hit*2.-1.,1.);
            float gap=length(pos+LightDirection*dist)-length(stone.xyz/stone.w);
            shade=max(shade,smoothstep(.06,.35,gap)*(1.-smoothstep(1.,3.,gap)));
        }
    }
    col*=1.-shade*.35*smoothstep(.4,1.3,t);
    if (ok && opened>0.) {
        float radius=length((pos+EyeOffset).xz);
        col+=gold*.72*exp(-pow(abs(radius-opened*30.)/4.,2.));
    }
    return col;
}
vec3 watch(vec3 col,vec2 p,float t,float hand,float locked,float opened,bool ok) {
    float a=smoothstep(.12,.9,t)*(1.-smoothstep(ok?.1:.5,ok?.85:1.2,opened));
    if(a<.001) return col;
    float x=clamp((t-.12)/1.13,0.,1.)-1.;
    float scale=mix(.62,1.,1.+2.9*x*x*x+1.9*x*x)*mix(1.,.93,cubic((t-4.15)/.85));
    scale*=ok ? 1.+.45*cubic(opened) : 1.-.1*smoothstep(.3,1.2,opened);
    if(!ok && locked>0.) p.x-=sin(t*90.)*4.*(1.-smoothstep(0.,.6,locked));
    p/=scale*1.05;
    float r=length(p);
    vec3 c=mix(col,gold,.24*(1.-clamp((r-171.)/209.,0.,1.)));
    layer(c,tile(0,p),1.);
    layer(c,tile(1,p+vec2(0.,255.-7.*exp(-pow(abs(t-.36)/.10,2.)))),1.);
    float face=t<5. ? mix(.3,.97,cubic((t-3.95)/1.05)) : 1.-.8*smoothstep(5.,6.,t);
    layer(c,tile(2,p),face);
    if (r<167.2) {
        float aGear=hand*.35;
        c=mix(c,vec3(.031,.039,.071),1.-face);
        layer(c,tile(6,rotate(p-vec2(-28.,24.),aGear)),1.-face);
        layer(c,tile(7,rotate(p-vec2(80.,-68.),-aGear*40./22.+.07)),1.-face);
        layer(c,tile(8,rotate(p-vec2(98.,28.),aGear*40./17.-.12)),1.-face);
        layer(c,tile(9,rotate(p-vec2(-92.,-78.),-aGear*40./13.+.2)),1.-face);
        float osc=sin(t*9.)*1.1*(ok ? 1. : 1.-smoothstep(0.,.3,Phase.w));
        layer(c,tile(10,rotate(p-vec2(-58.,95.),osc)),1.-face);
    }
    layer(c,tile(14,p),1.-face);
    layer(c,tile(3,p),t<5. ? mix(.55,.95,clamp((t-4.15)/.85,0.,1.)) : .96);
    if(r<160.){
        if(Phase.w<0.) for(int i=1;i<=10;i++){
            float trail=radians(min(8.,(.9+min(t,5.)*1.5))*1.6)*float(i);
            layer(c,tile(12,rotate(p,hand+trail)),.07*(1.-float(i)/11.));
            layer(c,tile(11,rotate(p,hand/12.+trail*.15)),.07*(1.-float(i)/11.));
        }
        layer(c,tile(11,rotate(p,hand/12.)),1.);
        layer(c,tile(12,rotate(p,hand)),1.);
        vec2 needle=rotate(p,hand*1.7);
        float line=(1.-smoothstep(.55,1.5,abs(needle.x)))*step(-160.,needle.y)*step(needle.y,38.);
        c=mix(c,vec3(1.,.62,.36),line);
        layer(c,tile(13,p),1.);
    }
    float crack=ok ? 0. : smoothstep(-.05,.35,locked);
    layer(c,mix(tile(4,p),tile(5,p),crack),1.);
    return mix(col,c,a);
}
float octagon(vec2 p,float rot) {
    float a=mod(atan(p.y,p.x)-rot,PI/4.)-PI/8.;
    return length(p)*cos(a)/cos(PI/8.);
}
vec3 iris(vec3 col,vec2 p,float aperture,float t,float opened){
    float boundary=octagon(p,-t*.22+PI/8.)-aperture;
    float hold=smoothstep(4.5,5.,t)*(1.-smoothstep(0.,.3,opened));
    float radial=clamp((length(p)-20.)/740.,0.,1.);
    vec3 mid=vec3(7.,13.,30.)/255.;
    vec3 metal=radial<.45 ? mix(vec3(17.,34.,70.)/255.,mid,radial/.45)
                          : mix(mid,vec3(2.,4.,9.)/255.,(radial-.45)/.55);
    vec3 chamber=mix(vec3(.004,.008,.024),metal,hold);
    if(aperture<2.) return chamber;
    float seams=0.;
    for(int i=0;i<8;i++) {
        float ang=-t*.22+float(i)*PI/4.+PI/8.;
        vec2 v=vec2(cos(ang),sin(ang))*aperture;
        vec2 lead=vec2(cos(ang+PI/4.),sin(ang+PI/4.))*aperture;
        vec2 dir=normalize(v-lead), d=p-v;
        if(dot(d,dir)>0.) seams=max(seams,1.-smoothstep(.1,1.2,abs(dir.x*d.y-dir.y*d.x)));
    }
    col=mix(col,chamber+gold*seams*.16,smoothstep(-.7,.7,boundary));
    return col+gold*min(aperture/120.,1.)*(.85*exp(-abs(boundary)*.8)+.23*exp(-abs(boundary)*.09));
}
// Each column owns a small set of particles; evaluate only the columns crossing this pixel.
vec3 dust(vec2 p,float t,float locked,float opened,bool ok){
    float k=smoothstep(.5,1.4,t)*(1.-smoothstep(4.2,4.9,t));
    float hold=smoothstep(4.7,5.5,t)*(1.-smoothstep(.1,.7,opened));
    vec3 c=vec3(0.);
    for(int j=-1;j<=1;j++) {
        float id=floor(p.x/6.)+float(j), x=(id+hash(id))*6.;
        float y=mod(hash(id+3.)*840.-t*(160.+hash(id+2.)*520.)*(.3+1.9*k)+420.,840.)-420.;
        float streak=(1.-smoothstep(.35,1.5,abs(p.x-x)))*smoothstep(-1.,1.,p.y-y)*(1.-smoothstep(0.,2.,p.y-y-(8.+40.*hash(id+5.))*(.4+k*1.8)));
        c+=mix(gold,vec3(.67,.84,1.),step(.85,hash(id+7.)))*streak*k*(.25+.6*hash(id+1.));
        float sid=floor(p.x/18.)+float(j);
        vec2 sand=vec2((sid+hash(sid))*18.+8.*sin(t*.6+sid),mod(hash(sid+4.)*740.-t*(25.+hash(sid+1.)*60.)+370.,740.)-370.);
        c+=gold*hold*(1.-smoothstep(.6,2.1,length(p-sand)))*(.2+.5*pow(abs(sin(t*1.7+sid)),2.));
    }
    for(int i=0;i<3;i++){
        float f=fract(t+float(i)/3.);
        c+=gold*hold*(1.-f)*(1.-f)*.37*(1.-smoothstep(.4,1.8,abs(length(p)-(218.5+380.*f)*1.05)));
    }
    if(locked>0. && locked<2.2){
        if(ok) {
            float f=1.-pow(1.-clamp(locked/1.1,0.,1.),3.);
            c+=gold*(1.-f)*exp(-abs(length(p)-(199.5+640.*f))*.35);
            float sector=(atan(p.y,p.x)+PI)*25.46;
            for(int j=-1;j<=1;j++){
                float id=floor(sector)+float(j), a=(id+hash(id))/25.46-PI;
                vec2 spark=vec2(cos(a),sin(a))*(199.5+locked*(140.+560.*hash(id+2.))*.8);
                c+=gold*(1.-smoothstep(1.,3.,distance(p,spark)))*max(0.,1.-locked/(.9+hash(id+1.)));
            }
        } else if(abs(p.x)<160.) {
            float id=floor(p.x/2.), f=clamp((locked-hash(id)*.7)/1.4,0.,1.);
            c+=vec3(.78,.84,.96)*(1.-f)*step(.001,f)*(1.-smoothstep(1.,3.+6.*f,abs(p.y-40.-560.*f*f)));
        }
    }
    return c;
}
void main(){
    float t=Clock.x, locked=Clock.z, opened=Clock.w;
    bool ok=Phase.y>.5;
    float scale=min(Resolution.x/1280.,Resolution.y/720.);
    vec2 p=(uv-.5)*Resolution*vec2(1.,-1.)/scale-vec2(0.,22.);
    float radius=Phase.x*max(1.,length(Resolution/scale)/1469.);
    vec3 col=radius>1. ? landscape(t,opened,ok) : vec3(0.);
    if(Phase.x<1149.) col=iris(col,p,radius,t,opened);
    col=watch(col,p,t,Clock.y,locked,opened,ok)+dust(p,t,locked,opened,ok)*1.7;
    frag=vec4(col,1.);
}
