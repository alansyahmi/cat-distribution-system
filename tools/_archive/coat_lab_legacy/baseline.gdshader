shader_type spatial;
render_mode cull_disabled;
uniform sampler2D face_map : filter_linear, repeat_disable;
uniform sampler2D features : filter_linear, repeat_disable;
uniform sampler2D torso : filter_linear, repeat_disable;
uniform sampler2D pads : filter_linear, repeat_disable;
uniform sampler2D patterns : filter_linear, repeat_disable;
uniform sampler2D markings : filter_linear, repeat_disable;
uniform sampler2D details : filter_linear, repeat_disable;
uniform vec4 base : source_color = vec4(0.85,0.49,0.20,1.);
uniform vec4 dark : source_color = vec4(0.32,0.14,0.07,1.);
uniform vec4 accent : source_color = vec4(0.90,0.42,0.12,1.);
uniform vec4 white : source_color = vec4(1.,0.95,0.85,1.);
uniform vec4 eye : source_color = vec4(0.93,0.65,0.21,1.);
uniform vec4 skin : source_color = vec4(0.88,0.47,0.47,1.);
uniform int pattern : hint_enum("Solid","Tabby","Classic","Spots","Calico","Tortoiseshell") = 1;
uniform float points : hint_range(0.,1.) = 0.;
uniform float bib : hint_range(0.,1.) = 0.;
uniform float socks : hint_range(0.,1.) = 0.;
uniform float blaze : hint_range(0.,1.) = 0.;
uniform float tip : hint_range(0.,1.) = 0.;
uniform float spotting : hint_range(0.,1.) = 0.;
uniform float muzzle : hint_range(0.,1.) = 0.6;
uniform sampler2D fur : filter_linear, repeat_disable;
uniform float softness : hint_range(0.,1.) = 0.9;
uniform bool eye_enabled = true;
uniform bool ear_enabled = true;
uniform bool pads_enabled = true;
uniform vec4 ear_color : source_color = vec4(.88,.47,.47,1.);
uniform vec4 pad_color : source_color = vec4(.64,.38,.38,1.);
uniform int inspect = 0;

// Stay inside the baked five-pixel gutter at UV cuts.
vec4 feather(sampler2D tex, vec2 coord) {
    vec2 step_uv = vec2(1.65, 0.) / vec2(textureSize(tex,0));
    return texture(tex,coord)*.28 + .18*(
        texture(tex,coord+step_uv)+texture(tex,coord-step_uv)+
        texture(tex,coord+step_uv.yx)+texture(tex,coord-step_uv.yx));
}

void fragment(){
    vec4 f=texture(face_map,UV), h=texture(features,UV);
    vec4 t=texture(torso,UV), p=texture(pads,UV);
    vec4 a=texture(patterns,UV), b=texture(markings,UV), d=texture(details,UV);
    vec4 nap = texture(fur,UV);
    float hair = dot(nap.rga-vec3(.5),vec3(.62,.30,.08));
    float strength = inspect==0 ? softness : 0.;
    vec2 brush = UV + strength*vec2(hair,nap.g-.5)*.0024;
    if (strength>0.) {
        a=mix(a,feather(patterns,brush),strength);
        b=mix(b,feather(markings,brush),strength);
        t=mix(t,feather(torso,brush),strength);
    }
    vec3 coat=base.rgb;
    if (pattern==1) coat=mix(coat,dark.rgb,a.r);
    if (pattern==2) coat=mix(coat,dark.rgb,b.a);
    if (pattern==3) coat=mix(coat,dark.rgb,b.b);
    if (pattern==4) coat=mix(coat,mix(accent.rgb,dark.rgb,a.b),a.g);
    if (pattern==5) coat=mix(dark.rgb,accent.rgb,a.g);
    coat=mix(coat,dark.rgb,a.a*points);
    float light=max(max(bib*min(1.,t.r+t.g),socks*max(t.b,t.a)),max(blaze*b.r,tip*h.a));
    light=max(light,max(spotting*b.g,muzzle*min(1.,h.g+h.b)));
    coat=mix(coat,white.rgb,light);
    float facing=clamp(dot(NORMAL,VIEW),0.,1.);
    float edge=pow(1.-facing,2.4);
    float up=clamp((INV_VIEW_MATRIX*vec4(NORMAL,0.)).y*.5+.5,0.,1.);
    vec3 tint=mix(vec3(.78,.70,.80),vec3(1.06,1.,.91),smoothstep(.1,.94,up));
    float occlusion=mix(.40,1.,nap.b);
    vec3 velvet=coat*tint*occlusion*(1.+.245*hair+.085*(nap.a-.5));
    coat=mix(coat,velvet,strength);
    coat=mix(coat,ear_color.rgb,ear_enabled?clamp(f.b+f.a,0.,1.):0.);
    coat=mix(coat,pad_color.rgb,pads_enabled?clamp(p.r+p.g,0.,1.):0.);
    coat=mix(coat,mix(skin.rgb*.6,vec3(.032,.014,.016),points),h.r);
    vec3 amber=(eye_enabled?eye.rgb:vec3(.34,.19,.06))*mix(1.22,.16,smoothstep(.17,.87,d.a));
    float sky=smoothstep(.52,.64,d.a)*(1.-smoothstep(.7,.93,d.a));
    vec3 glass=vec3(.012,.005,.004)+vec3(.025,.045,.08)*sky;
    vec3 eyes=mix(vec3(.016,.006,.005),mix(amber,glass,d.g),d.r);
    float e=clamp(f.r+f.g,0.,1.);
    ALBEDO=mix(coat,eyes,e);
    ROUGHNESS=mix(0.88,0.21,e);
    EMISSION=e*(vec3(1.,.97,.85)*d.b+.22*eyes);
    float fibre=strength*(1.-e)*(1.-h.r);
    float glow=edge*(.25+.75*up)*nap.b;
    EMISSION+=fibre*glow*(.33*sqrt(coat)+vec3(.056,.037,.026));
    SPECULAR=mix(.23,.15,fibre);
    if (inspect>0) {
        ALBEDO=vec3(0.);
        EMISSION=vec3(inspect==1?light:(inspect==2?a.r:a.a));
    }
}


