import * as T from "three";
export function shade(o) {
  o.material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness:
      {
        Head: 0.56,
        Frames: 0.28,
        Hair: 0.39,
        Eyes: 0.32,
        Mug: 0.29,
        Tea: 0.53,
        Sofa: 0.91,
      }[o.name] ?? 0.71,
  });
  if (!["Sofa", "Tea", "Mug"].includes(o.name)) {
    o.material.userData.character = true;
    const skin = o.name === "Head";
    const hair = o.name === "Hair";
    const polished = o.name === "Frames" || o.name === "Eyes";
    // Cache compiled programs separately for the skin, hair, glass and fabric.
    o.material.customProgramCacheKey = () =>
      skin ? "skin" : hair ? "hair" : polished ? "polished" : "fabric";

    o.material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
          vec3 sight = normalize(vViewPosition);
          float edge = pow(1.0-clamp(dot(normal,sight),0.0,1.0), 3.2);
          float velvet = pow(edge,0.55);
          vec3 bounce = vec3(.12,.10,.095)*diffuseColor.rgb;
          outgoingLight = outgoingLight*${skin ? ".76" : ".85"} + bounce + diffuseColor.rgb*.16*velvet +
            mix(vec3(.72,.50,.25),vec3(.30,.47,.73),smoothstep(-.6,.72,normal.x))*edge*smoothstep(-.62,.45,normal.y)*${polished ? ".36" : ".84"};
          ${
            skin
              ? `float wrap = smoothstep(-.85,.65,dot(normal,vec3(-.52,.36,.77)));
          outgoingLight += diffuseColor.rgb * mix(vec3(.15,.061,.045),vec3(.235,.18,.155),wrap);`
              : ""
          }
          ${
            hair
              ? `float sweep = max(0.,dot(normal,normalize(sight+vec3(-.72,1.,.2))));
          outgoingLight += vec3(.12,.073,.04)*pow(sweep,19.) + vec3(.035,.036,.068)*velvet;`
              : ""
          }
          #include <opaque_fragment>`,
      );
    };
  }
}
