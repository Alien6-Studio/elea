import { test, expect } from "@playwright/test";
import { cssPhotoFilter, renderPhoto, type PhotoRecipe } from "@alien6-studio/elea-media/photographic";

test("encoded brightness in native CSS, SVG and available WebGL matches the RGBA reference", async ({ page }) => {
  const recipe: PhotoRecipe = {
    version: 1,
    space: "srgb",
    enabled: true,
    intensity: 1,
    dither: false,
    operations: [{ kind: "brightness", factor: 0.75 }],
  };
  const source = [32, 128, 240];
  const expected = source.map(
    (value) =>
      renderPhoto({ width: 1, height: 1, data: Uint8ClampedArray.of(value, value, value, 255) }, recipe).data[0]!,
  );
  const patches = source
    .map((value) => '<i style="background:rgb(' + [value, value, value].join(" ") + ')"></i>')
    .join("");
  await page.setContent(
    "<style>*{margin:0}section{display:flex;width:48px}i{width:16px;height:16px}</style>" +
      '<svg width="0" height="0" style="position:absolute"><filter id="grade" color-interpolation-filters="sRGB"><feComponentTransfer>' +
      ["R", "G", "B"].map((c) => "<feFunc" + c + ' type="linear" slope="0.75"/>').join("") +
      "</feComponentTransfer></filter></svg>" +
      '<section style="filter:' +
      cssPhotoFilter(recipe) +
      '">' +
      patches +
      '</section><section style="filter:url(#grade)">' +
      patches +
      "</section>",
  );
  const screenshot = await page.screenshot({ clip: { x: 0, y: 0, width: 48, height: 32 } });
  const samples = await page.evaluate(async (base64) => {
    const img = new Image();
    img.src = "data:image/png;base64," + base64;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 48;
    canvas.height = 32;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return [8, 24].map((y) => [8, 24, 40].map((x) => ctx.getImageData(x, y, 1, 1).data[0]!));
  }, screenshot.toString("base64"));
  for (const row of samples) row.forEach((value, i) => expect(Math.abs(value - expected[i]!)).toBeLessThanOrEqual(1));
  const gpu = await page.evaluate((input) => {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
    if (!gl) return null;
    const program = gl.createProgram()!;
    const shaders = [
      [
        gl.VERTEX_SHADER,
        "#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}",
      ],
      [
        gl.FRAGMENT_SHADER,
        "#version 300 es\nprecision highp float;uniform float grey;out vec4 colour;void main(){colour=vec4(vec3(grey*0.75),1.);}",
      ],
    ] as const;
    for (const [kind, text] of shaders) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw new Error(gl.getShaderInfoLog(shader) ?? "Shader failed");
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("Unable to link test shader");
    gl.useProgram(program);
    gl.disable(gl.DITHER);
    const grey = gl.getUniformLocation(program, "grey");
    return input.map((v) => {
      gl.uniform1f(grey, v / 255);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const pixel = new Uint8Array(4);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      return pixel[0]!;
    });
  }, source);
  gpu?.forEach((value, i) => expect(Math.abs(value - expected[i]!)).toBeLessThanOrEqual(1));
  console.log("Brightness probes", JSON.stringify({ cpu: expected, css: samples[0], svg: samples[1], webgl2: gpu }));
});
