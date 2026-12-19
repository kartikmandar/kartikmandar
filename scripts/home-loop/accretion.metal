#include <metal_stdlib>
using namespace metal;
constant float pi = M_PI_F;
constant float tau = 2*pi;
float hash(float2 p) {
    uint2 q = as_type<uint2>(int2(p));
    uint v = q.x * 1597334677u ^ q.y * 3812015801u;
    v = (v ^ (v >> 16)) * 0x7feb352du;
    v = (v ^ (v >> 15)) * 0x846ca68bu;
    return float(v ^ (v >> 16)) / 4294967296.0;
}
float noise(float2 p) {
    float2 i=floor(p), f=fract(p);
    f=f*f*(3-2*f);
    return mix(mix(hash(i),hash(i+float2(1,0)),f.x),
               mix(hash(i+float2(0,1)),hash(i+1),f.x),f.y);
}
float dust(float2 p) {
    float a=0, w=.48;
    for(int n=0;n<8;n++){
        a+=w*noise(p);
        p=float2(.8*p.x-.6*p.y,.6*p.x+.8*p.y)*2.09+3.1;
        w*=.54;
    }
    return a;
}
float3 sky(float3 dir) {
    float2 p=float2(atan2(dir.x, -dir.z),asin(clamp(dir.y,-1.f,1.f)));
    float2 st=p*float2(2.4,2.4);
    float d=dust(st*2+9);
    float lane=st.y+.46*st.x-.6+.38*(d-.5);
    float l=exp(-2.2*abs(lane));
    float clump=dust(4*st+2*d);
    float extinction=exp(-5*abs(lane+.06))*smoothstep(.38,.67,clump);
    float3 c=float3(.001,.002,.006)+float3(.022,.038,.071)*l*pow(d*1.6,3.f);
    c+=float3(.11,.065,.044)*l*l*pow(clump,3.f);
    for(int i=0;i<4;i++){
        float2 s=p*(125.f*exp2(float(i)));
        float2 q=floor(s);
        float h=hash(q+23);
        float2 r=(fract(s)-.12-.76*float2(hash(q),hash(q-41)));
        float k=dot(r,r)*pow(25.f/exp2(float(i)),2.f);
        float3 tint=mix(float3(.45,.66,1),float3(1,.77,.53),hash(q-81));
        c+=tint*(exp(-k*1.9f)+.036*exp(-k*.20f))*pow(h,28.f)*(2.1f*l+.63)*exp2(-float(i)*.86f);
    }
    return c*(1-.89*extinction);
}

// A ray is planar in Schwarzschild spacetime. Observer at infinity, b and r
// in GM/c². Integrate u=1/r vs orbital angle; u(0)=0, u'(0)=1/b.
struct Ray { float4 hits; float4 background; };
float2 derivative(float2 s) {return float2(s.y, 3*s.x*s.x-s.x);}
kernel void trace(device Ray* table [[buffer(0)]], uint2 id [[thread_position_in_grid]], uint2 size [[threads_per_grid]]) {
    bool portrait=size.x<size.y;
    float2 center=portrait?float2(.51,.348):float2(.656,.423);
    float scale=portrait?.042:.032;
    float tilt=portrait?.21:.178;
    float inc=.091;
    for(int i=0;i<4;i++){
        float2 uv=(float2(id)+float2(.25+.5*(i%2),.25+.5*(i/2))-center*float2(size))/(min(size.x,size.y)*scale);
        float2 p=float2(cos(tilt)*uv.x-sin(tilt)*uv.y,-sin(tilt)*uv.x-cos(tilt)*uv.y);
        float b=max(.001f,length(p));
        float3 eye=float3(0,sin(inc),cos(inc));
        float3 side=float3(p.x,p.y*cos(inc),-p.y*sin(inc))/b;
        float hit=atan2(eye.y,-side.y);
        float3 point=cos(hit)*eye+sin(hit)*side;
        float angle=atan2(point.z,point.x);
        float2 s=float2(0,1/b);
        float a=0;
        float2 radii=0;
        float3 bg=0;
        int n=0;
        for(int j=0;j<320;j++){
            float step=min(.042f,hit-a);
            float2 k1=derivative(s),k2=derivative(s+.5*step*k1),k3=derivative(s+.5*step*k2),k4=derivative(s+step*k3);
            float2 t=s+(step/6)*(k1+2*k2+2*k3+k4);
            if(t.x<=0){
                float outAngle=a+step*s.x/(s.x-t.x);
                bg=sky(eye*cos(outAngle)+side*sin(outAngle));break;
            }
            if(t.x>=.5)break;
            s=t;a+=step;
            if(a>=hit-1e-5){
                float r=1/s.x;
                if(r>5.99 && r<50 && n<2) radii[n]=r;
                ++n;
                hit+=pi;
            }
        }
        // Unresolved higher orders of the ring.
        float rim=exp(-abs(b-3*sqrt(3.f))*38.f);
        bg+=rim*float3(1,.61,.32);
        table[(id.y*size.x+id.x)*4+i]={float4(radii,angle,p.x*cos(inc)),float4(bg,b)};
    }
}

// Differential rotation on a cylinder. The two patterns overlap when
// re-seeding, so the velocity follows r^-3/2 even across the loop boundary.
float flow(float a,float lr,float phase) {
    float age=fract(phase)-.5;
    float theta=a-4.1*age*exp(-1.5*lr);
    float2 q=float2(cos(theta),sin(theta));
    float warp=noise(q*4.1+lr*14);
    float shear=lr*38+warp*1.04+.48*sin(3*theta+lr*19);
    float f=0, w=.56;
    float current=dust(q*10+lr*29+warp*1.6);
    shear+=.63*current;
    for(int i=0;i<6;i++) {
        f+=w*noise(q*float2(6,7)+float2(shear,-shear*.58));
        q=q*2.15+1.6;shear*=2.07;w*=.56;
    }
    return .77*f+.42*current-.09;
}
float3 disk(float r,float angle,float bx,float phase){
    float lr=log(r/6);
    float weight=.5-.5*cos(tau*phase);
    float f=mix(flow(angle,lr,phase+.5),flow(angle,lr,phase),weight);
    float ridge=noise(float2(lr*143,4.2));
    float density=exp(4.65*(f-.63)+.56*(ridge-.5));
    // Keplerian frequency shift for a static distant observer.
    float g=sqrt(1-3/r)/(1+bx*pow(r,-1.5f));
    float edge=smoothstep(6.f,6.6f,r)*(1-smoothstep(21.f,50.f,r));
    float intensity=edge*density*pow(6/r,2.75f)*pow(g,3.f);
    float temp=pow(6/r,.75f)*g;
    float3 tint=mix(float3(1,.14,.028),float3(1,.51,.23),smoothstep(.18f,.92f,temp));
    tint=mix(tint,float3(1,.84,.64),smoothstep(.7f,1.35f,temp));
    return tint*intensity*5.8;
}
kernel void emit(device const Ray* table [[buffer(0)]],device half4* light [[buffer(1)]], constant float& phase [[buffer(3)]],uint2 id [[thread_position_in_grid]],uint2 size [[threads_per_grid]]) {
    uint pixel=id.y*size.x+id.x;
    float3 c=0;
    for(int i=0;i<4;i++){
        Ray ray=table[4*pixel+i];
        float4 h=ray.hits;
        float3 l=ray.background.rgb;
        if(h.y>0)l=l*smoothstep(10.f,34.f,h.y)+.67*disk(h.y,h.z+pi,h.w,phase);
        if(h.x>0)l=l*smoothstep(12.f,42.f,h.x)+disk(h.x,h.z,h.w,phase);
        c+=l;
    }
    light[pixel]=half4(half3(.25*c),1.h);
}
kernel void expose(device const half4* light [[buffer(1)]],device uchar4* rgba [[buffer(2)]],uint2 id [[thread_position_in_grid]],uint2 size [[threads_per_grid]]) {
    uint pixel=id.y*size.x+id.x;
    float3 color=float3(light[pixel].rgb);
    float3 glow=0;
    float spin=hash(float2(id))*tau;
    float2 v=float2(cos(spin),sin(spin));
    float scale=min(size.x,size.y)/1080.f;
    for(int j=0;j<96;j++) {
        float s=(j+.5)/96.f;
        int2 d=clamp(int2(float2(id)+v*scale*(2+108*s*s*s)),int2(0),int2(size)-1);
        glow+=min(float3(4),float3(light[d.x+d.y*size.x].rgb));
        v=float2(-.7373689*v.x-.6754903*v.y,.6754903*v.x-.7373689*v.y);
    }
    color+=glow*(.225/96);
    color=1-exp(-color);
    float3 display=pow(max(float3(0),color),float3(.48));
    rgba[pixel]=uchar4(uchar3(saturate(display+(hash(float2(id))-.5)/255)*255+.5),255);
}

// Equirectangular star shell for the interactive story. The same dust and
// population as the hero, averaged over 16 rays per texel before downsampling.
kernel void panorama(device uchar4* rgba [[buffer(2)]],uint2 id [[thread_position_in_grid]],uint2 size [[threads_per_grid]]) {
    float3 c=0;
    for(int i=0;i<16;i++){
        float2 uv=(float2(id)+(float2(i%4,i/4)+.5)/4)/float2(size);
        float lon=tau*uv.x, lat=pi*(.5-uv.y);
        float3 v=float3(-cos(lon)*cos(lat),sin(lat),sin(lon)*cos(lat));
        float a=.54;
        float3 dir=float3(v.x,v.y*cos(a)-v.z*sin(a),v.z*cos(a)+v.y*sin(a));
        // Taper the longitude seam and poles behind the viewer.
        float edge=smoothstep(-1.f,-.87f,-dir.z)*smoothstep(0.f,.06f,1-abs(dir.y));
        c+=mix(float3(.001,.002,.006),sky(dir),edge);
    }
    float3 display=pow(1-exp(-c/16),float3(.46));
    rgba[id.y*size.x+id.x]=uchar4(uchar3(saturate(display)*255+.5),255);
}
