import { chromium } from "playwright";
import { sculptureStudies } from "./aperture.mjs";
import { printStudies } from "./prints.mjs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const assets = new URL("../../../docs/assets/masterpieces/", import.meta.url);
const images = { ...(await sculptureStudies()), ...(await printStudies()) };
const img = (file, style = "") =>
  '<img alt="" style="' +
  style +
  '" src="' +
  ("data:image/webp;base64," + images[file].toString("base64")) +
  '">';
const plates = [
  [
    "Aperture",
    "Optical sculpture",
    [
      [
        "Torsion",
        "Seven openings turn into one deep passage.",
        '<div class="dark">' +
          img("torsion", "width:95%;height:90%;left:16%;top:-2%") +
          '<b class="light" style="top:8%;left:5%">Aper<br>ture.</b><small>INCIDENT LIGHT　／　SECTION A</small></div>',
      ],
      [
        "Colonnade",
        "Eleven upright fins hold a narrow corridor.",
        '<div class="pearl">' +
          img("colonnade", "width:115%;height:78%;left:-6%;top:-3%") +
          '<b style="bottom:2%;left:4%;font-size:64px">Aperture</b></div>',
      ],
      [
        "Coil",
        "Eight circular sections fold into a compact knot.",
        '<div class="dark">' +
          img("coil", "width:80%;height:72%;left:10%;top:6%") +
          '<b class="light" style="bottom:15%;width:100%;text-align:center;font-size:41px">A P E R T U R E</b><small>VIEW ALONG THE AXIS</small></div>',
      ],
    ],
  ],
  [
    "Impressions",
    "Photographic montage",
    [
      [
        "Contact sheet",
        "A serial reading in four adjacent crops.",
        '<div class="paper">' +
          ["carbon", "carmine", "negative", "carbon"]
            .map((im, i) =>
              img(
                im,
                "width:44%;height:36%;object-fit:cover;left:" +
                  (5 + (i % 2) * 46) +
                  "%;top:" +
                  (4 + Math.floor(i / 2) * 37) +
                  "%",
              ),
            )
            .join("") +
          '<b class="serif" style="bottom:3%;left:4%;font-size:42px">Impressions.</b></div>',
      ],
      [
        "Register slip",
        "A red separation cuts across the figure and the fold.",
        '<div class="paper">' +
          img("carbon", "width:75%;height:100%;object-fit:cover;left:25%") +
          img(
            "carmine",
            "width:98%;height:106%;object-fit:cover;left:15%;clip-path:polygon(47% 0,68% 0,51% 100%,30% 100%)",
          ) +
          '<b class="serif" style="left:3%;top:4%;font-size:67px">Impres<br><i>sions.</i></b><small style="color:#342127">EILEEN COLLINS　／　FLIGHT RECORD</small></div>',
      ],
      [
        "Counterform",
        "A face emerges through a circular paper aperture.",
        '<div style="background:#35214c">' +
          img(
            "negative",
            "width:105%;height:92%;object-fit:cover;clip-path:ellipse(37% 45% at 50% 50%);left:-3%",
          ) +
          '<b class="serif light" style="bottom:1%;left:4%;font-size:44px">Impressions.</b></div>',
      ],
    ],
  ],
  [
    "Resonance",
    "Harmonic field",
    [
      [
        "Trefoil · 2 : 3",
        "Two turns around the axis, three around the tube.",
        '<div class="violet">' +
          img(
            "trefoil",
            "width:110%;height:86%;object-fit:contain;top:3%;left:-5%",
          ) +
          '<b class="mono" style="bottom:5%;left:4%">Resonance_</b></div>',
      ],
      [
        "Cinquefoil · 3 : 5",
        "Five crossings crowd the centre of the field.",
        '<div class="violet">' +
          img(
            "cinquefoil",
            "width:105%;height:80%;top:7%;left:13%;object-fit:contain",
          ) +
          '<b class="mono" style="top:3%;left:3%;writing-mode:vertical-rl;font-size:27px">RESONANCE</b><small>03 / 05</small></div>',
      ],
      [
        "Rosette · 1 : 4",
        "All filaments collapse onto one projected line.",
        '<div class="violet">' +
          img(
            "rosette",
            "width:84%;height:75%;top:18%;left:8%;object-fit:contain",
          ) +
          '<b class="mono" style="top:3%;left:3%;font-size:34px">Resonance</b></div>',
      ],
    ],
  ],
];
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1456, height: 668 },
    deviceScaleFactor: 1,
  });

  for (const [title, subtitle, candidates] of plates) {
    await page.setContent(
      "<style>*{box-sizing:border-box}body{margin:0;padding:40px 42px;background:#f3efe7;color:#201f21;font:16px Arial,sans-serif}header,footer{display:flex;justify-content:space-between;align-items:baseline}h1{font:64px Georgia;margin:0 0 25px;letter-spacing:-4px}header span,footer,small{font:12px monospace;letter-spacing:.08em}main{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}.frame>div{height:374px;position:relative;overflow:hidden}.frame img,b,small{position:absolute}.frame img{object-fit:contain}.frame b{font:bold 72px/.87 Arial;letter-spacing:-.08em}.frame small{left:5%;bottom:4%;color:#e1e2d9;font-size:9px}.dark{background:#0b1113}.pearl,.paper{background:#ede5d7}.violet{background:#211832}.light{color:#f2eee1}.frame .serif{font-family:Georgia;font-weight:400}.frame .mono{font:44px monospace;color:#d9ff88;letter-spacing:-.1em}h2{font:26px Georgia;margin:12px 0 5px}p{margin:0;font:15px/1.3 Arial}footer{margin-top:24px;padding-top:12px;border-top:1px solid #8e887a}</style><header><h1>" +
        title +
        "</h1><span>ELEA　/　STUDIO EDITIONS　　0.1.10</span></header><main>" +
        candidates
          .map(
            ([name, caption, art]) =>
              '<section><div class="frame">' +
              art +
              "</div><h2>" +
              name +
              "</h2><p>" +
              caption +
              "</p></section>",
          )
          .join("") +
        "</main><footer><span>" +
        subtitle.toUpperCase() +
        "</span><span>STATIC OPENING STUDIES</span></footer>",
    );
    await page.evaluate(() =>
      Promise.all(Array.from(document.images, (i) => i.decode())),
    );
    const shot = await page.screenshot();
    await sharp(shot)
      .webp({ quality: 89 })
      .toFile(fileURLToPath(assets) + title.toLowerCase() + "-studies.webp");
  }
} finally {
  await browser.close();
}
