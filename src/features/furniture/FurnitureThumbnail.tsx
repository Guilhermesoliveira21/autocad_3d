import { isDetailedCar, vehicleCanvas } from "./catalog/vehicleArt";
import { sceneParts } from "./catalog/sceneGeometry";
import { memo, useState } from "react";
import type { ReactNode } from "react";
import type { FurnitureDefinition } from "../../types";
import { FurnitureIcon } from "./FurnitureIconMap";
import { GrassThumbnail } from "../landscaping/components/GrassThumbnail";
import { isGrassDefinition } from "../landscaping/catalog/grassCatalog";

const Stroke = ({ children }: { children: ReactNode }) => (
  <g fill="none" stroke="#40504b" strokeWidth="2" strokeLinejoin="round">
    {children}
  </g>
);

export const FurnitureThumbnail = memo(function FurnitureThumbnail({
  item,
}: {
  item: FurnitureDefinition;
}) {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  if (isGrassDefinition(item.id)) return <GrassThumbnail item={item}/>;
  if (
    item.id.startsWith("arq-") &&
    item.image2D &&
    failedImage !== item.image2D
  )
    return (
      <img
        src={item.image2D}
        onError={() => setFailedImage(item.image2D ?? null)}
        alt={item.name}
        loading="lazy"
        style={{ width: "100%", height: "100%", objectFit: "contain" }}
      />
    );
  if (isDetailedCar(item.id))
    return (
      <img
        src={vehicleCanvas(item.id, item.color).toDataURL()}
        alt={item.name}
        style={{ width: "100%", height: "100%", objectFit: "contain" }}
      />
    );
  if (item.category === "Cenários") {
    const scale = 76 / Math.max(item.width, item.depth),
      w = item.width * scale,
      d = item.depth * scale;
    return (
      <svg
        viewBox="0 0 96 84"
        width="100%"
        height="100%"
        aria-label={item.name}
      >
        {sceneParts(item.id, item.color, item.secondaryColor).map((p, i) =>
          p.round ? (
            <ellipse
              key={i}
              cx={48 + p.x * w}
              cy={42 + p.z * d}
              rx={(p.w * w) / 2}
              ry={(p.d * d) / 2}
              fill={p.color}
            />
          ) : (
            <rect
              key={i}
              x={48 + (p.x - p.w / 2) * w}
              y={42 + (p.z - p.d / 2) * d}
              width={p.w * w}
              height={p.d * d}
              fill={p.color}
            />
          ),
        )}
      </svg>
    );
  }
  if (
    item.modelFormat === "gltf" &&
    item.thumbnail.startsWith("/") &&
    failedImage !== item.thumbnail
  )
    return (
      <>
        <img
          src={item.thumbnail}
          onError={() => setFailedImage(item.thumbnail)}
          alt={`Miniatura real de ${item.name}`}
          loading="lazy"
        />
        <span className="furniture-kind-icon" title="Modelo 3D CC0">
          <FurnitureIcon kind={item.kind} />
        </span>
      </>
    );
  const fill = item.color,
    secondary = item.secondaryColor;
  const common = { vectorEffect: "non-scaling-stroke" as const };
  const drawing = (() => {
    const name = item.name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    const has = (pattern: RegExp) => pattern.test(name);
    // Dedicated front/perspective-like icons, independent of the plan geometry.
    if (
      item.kind === "appliance" ||
      item.kind === "refrigerator" ||
      item.kind === "washer" ||
      item.kind === "electronics"
    ) {
      if (has(/air.?fryer/))
        return (
          <Stroke>
            <rect x="24" y="8" width="48" height="69" rx="15" fill="#303b3b" />
            <rect x="31" y="15" width="34" height="14" rx="4" fill="#152323" />
            <path d="M39 22h18" stroke="#91d9c5" />
            <rect x="28" y="35" width="40" height="33" rx="9" fill="#56605d" />
            <rect x="44" y="43" width="8" height="26" rx="3" fill="#dce4df" />
          </Stroke>
        );
      if (has(/batedeira/))
        return (
          <Stroke>
            <path
              d="M67 71V28Q67 16 52 16H31"
              strokeWidth="12"
              stroke="#8f9995"
            />
            <rect x="18" y="9" width="52" height="21" rx="10" fill={fill} />
            <path d="M34 30v19m10-19v19" />
            <path d="M21 48h39l-5 20H27z" fill="#b8c8c5" />
            <rect x="17" y="70" width="61" height="8" rx="4" fill={secondary} />
          </Stroke>
        );
      if (has(/liquidificador/))
        return (
          <Stroke>
            <path d="M28 12h38l-6 39H35z" fill="#c1dedf" />
            <path d="M66 19h9v23H63M28 10h39M47 19v22" />
            <rect x="31" y="51" width="33" height="27" rx="5" fill={fill} />
            <circle cx="48" cy="65" r="5" fill={secondary} />
          </Stroke>
        );
      if (has(/micro.ondas|forno/))
        return (
          <Stroke>
            <rect x="8" y="20" width="80" height="47" rx="5" fill={fill} />
            <rect x="15" y="27" width="51" height="33" rx="3" fill="#283c3c" />
            <path d="M19 53l40-19" stroke="#748c8c" />
            <rect x="71" y="27" width="12" height="9" rx="2" fill="#263e3b" />
            <circle cx="77" cy="48" r="4" fill={secondary} />
            <path d="M73 57h8" />
          </Stroke>
        );
      if (has(/cafeteira/))
        return (
          <Stroke>
            <rect x="20" y="10" width="56" height="65" rx="5" fill={fill} />
            <rect x="26" y="30" width="44" height="36" fill="#384643" />
            <path d="M37 30v10h20V30" />
            <path d="M35 46h23v16H35zM58 48h7v9h-7" fill="#f7f1e6" />
            <circle cx="61" cy="20" r="4" fill="#168969" />
          </Stroke>
        );
      if (has(/adega|cervejeira/))
        return (
          <Stroke>
            <rect x="23" y="7" width="50" height="72" rx="4" fill="#495451" />
            <rect x="29" y="13" width="38" height="59" rx="2" fill="#d0e0dd" />
            {[24, 39, 54].map((y) => (
              <g key={y}>
                <path d={`M30 ${y + 8}h36`} />
                {[35, 46, 57].map((x) => (
                  <rect
                    key={x}
                    x={x}
                    y={y - 7}
                    width="6"
                    height="14"
                    rx="2"
                    fill="#637d57"
                  />
                ))}
              </g>
            ))}
          </Stroke>
        );
      if (has(/ar.condicionado|depurador|coifa/))
        return (
          <Stroke>
            <rect x="8" y="25" width="80" height="32" rx="6" fill={fill} />
            <path d="M15 47h66M19 51h58" />
            <circle cx="76" cy="35" r="2" fill="#168969" />
          </Stroke>
        );
      if (has(/ventilador/))
        return (
          <Stroke>
            <circle cx="48" cy="32" r="24" fill="#dce7e3" />
            {[0, 120, 240].map((a) => (
              <ellipse
                key={a}
                cx="48"
                cy="20"
                rx="7"
                ry="12"
                fill={secondary}
                transform={`rotate(${a} 48 32)`}
              />
            ))}
            <circle cx="48" cy="32" r="4" fill="#34443e" />
            <path d="M48 56v17M30 77h36" strokeWidth="4" />
          </Stroke>
        );
      if (has(/torradeira|sanduicheira/))
        return (
          <Stroke>
            <rect x="13" y="29" width="70" height="39" rx="9" fill={fill} />
            <path d="M24 37h48M24 43h48" strokeWidth="4" />
            <circle cx="72" cy="58" r="4" fill={secondary} />
          </Stroke>
        );
      if (has(/chaleira|panela eletrica/))
        return (
          <Stroke>
            <path d="M25 31Q48 9 67 31L74 69H22z" fill={fill} />
            <path
              d="M67 30Q88 32 78 57M25 35L10 27l12 25M39 19h18"
              strokeWidth="4"
            />
          </Stroke>
        );
      if (has(/robo aspirador/))
        return (
          <Stroke>
            <circle cx="48" cy="43" r="32" fill="#46524e" />
            <circle cx="48" cy="43" r="24" fill={fill} />
            <circle cx="48" cy="30" r="6" fill={secondary} />
            <path d="M23 56l-9 10M73 56l9 10" />
          </Stroke>
        );
      if (has(/aspirador|ferro de passar/))
        return (
          <Stroke>
            <path d="M14 66Q25 39 62 39L80 65Z" fill={fill} />
            <path d="M33 40V27Q52 16 65 40" strokeWidth="6" />
            <path d="M15 68h66" />
          </Stroke>
        );
      if (has(/purificador|bebedouro|maquina de gelo/))
        return (
          <Stroke>
            <rect x="24" y="7" width="48" height="70" rx="5" fill={fill} />
            <rect x="31" y="29" width="34" height="32" rx="3" fill="#465653" />
            <path d="M41 36h14v8M48 44v6" stroke="#dce7e3" />
            <path d="M35 62h26" />
            <circle cx="59" cy="19" r="3" fill="#168969" />
          </Stroke>
        );
      if (has(/monitor|notebook|computador|teclado|impressora|mouse/))
        return (
          <Stroke>
            <rect x="10" y="12" width="76" height="48" rx="4" fill="#293735" />
            <rect x="15" y="17" width="66" height="38" fill="#a5c3cb" />
            <path d="M48 60v9M30 73h36" />
          </Stroke>
        );
      if (item.kind === "appliance" || item.kind === "electronics")
        return (
          <Stroke>
            <rect x="23" y="10" width="50" height="66" rx="6" fill={fill} />
            <rect x="31" y="18" width="34" height="15" rx="3" fill="#445653" />
            <path d="M33 48h30M33 54h30M33 60h30" />
            <circle cx="48" cy="40" r="3" fill={secondary} />
          </Stroke>
        );
    }
    if (item.kind === "sanitary" && has(/banheira/))
      return (
        <Stroke>
          <rect x="10" y="20" width="76" height="47" rx="20" fill="#f4f6f3" />
          <rect x="16" y="26" width="64" height="35" rx="16" fill="#c1d9dc" />
          <circle cx="72" cy="43" r="3" />
          <path d="M76 20v-7h-8" />
        </Stroke>
      );
    if (item.kind === "storage" && has(/bau|cesto/))
      return (
        <Stroke>
          <rect x="16" y="24" width="64" height="50" rx="7" fill={fill} />
          <rect x="12" y="19" width="72" height="13" rx="5" fill={secondary} />
          <path d="M42 36h12v7H42z" fill="#d9dfdb" />
        </Stroke>
      );
    if (item.kind === "storage" && has(/aparador|buffet/))
      return (
        <Stroke>
          <rect x="8" y="24" width="80" height="9" rx="2" fill={secondary} />
          <rect x="13" y="33" width="70" height="27" rx="2" fill={fill} />
          <path d="M16 60v16M80 60v16M48 33v27M24 45h14M58 45h14" />
        </Stroke>
      );

    if (item.kind === "sofa")
      return (
        <Stroke>
          <rect x="12" y="23" width="72" height="35" rx="7" fill={fill} />
          <rect x="18" y="16" width="60" height="16" rx="5" fill={secondary} />
          <rect x="8" y="20" width="12" height="42" rx="4" fill={secondary} />
          <rect x="76" y="20" width="12" height="42" rx="4" fill={secondary} />
          <path d="M48 27v28" />
        </Stroke>
      );
    if (item.kind === "bed")
      return (
        <Stroke>
          <rect x="20" y="8" width="56" height="70" rx="4" fill={fill} />
          <rect x="16" y="6" width="64" height="8" rx="2" fill={secondary} />
          <rect x="25" y="17" width="21" height="15" rx="4" fill="#f7f3eb" />
          <rect x="50" y="17" width="21" height="15" rx="4" fill="#f7f3eb" />
          <path d="M20 38h56" />
        </Stroke>
      );
    if (item.kind === "tv")
      return (
        <Stroke>
          <rect x="10" y="13" width="76" height="51" rx="3" fill="#1f2928" />
          <rect x="15" y="18" width="66" height="41" rx="1" fill="#6e8e91" />
          <path d="M48 64v9M35 75h26" />
        </Stroke>
      );
    if (
      item.kind === "wardrobe" ||
      item.kind === "cabinet" ||
      item.kind === "storage"
    )
      return (
        <Stroke>
          <rect x="15" y="9" width="66" height="65" rx="2" fill={fill} />
          <path d="M37 10v64M59 10v64M15 52h66" />
          <circle cx="33" cy="35" r="1.5" fill="#40504b" />
          <circle cx="55" cy="35" r="1.5" fill="#40504b" />
          <path d="M19 74v5M77 74v5" />
        </Stroke>
      );
    if (item.kind === "refrigerator")
      return (
        <Stroke>
          <rect x="24" y="5" width="48" height="75" rx="4" fill={fill} />
          <path d="M24 34h48M48 5v29M31 17v11M64 17v11M64 42v19" />
        </Stroke>
      );
    if (item.kind === "stove")
      return (
        <Stroke>
          <rect x="20" y="8" width="56" height="68" rx="3" fill={fill} />
          {[
            [33, 21],
            [63, 21],
            [33, 40],
            [63, 40],
          ].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="8" fill="#27312f" />
          ))}
          <rect x="27" y="53" width="42" height="18" rx="2" fill="#667674" />
        </Stroke>
      );
    if (item.kind === "sink")
      return (
        <Stroke>
          <rect x="8" y="17" width="80" height="50" rx="3" fill={fill} />
          <ellipse cx="48" cy="42" rx="22" ry="16" fill="#b9cccd" />
          <path d="M48 26V14c0-8 15-8 15 1v8" />
          <circle cx="48" cy="42" r="2" fill="#40504b" />
        </Stroke>
      );
    if (item.kind === "table" || item.kind === "desk")
      return (
        <Stroke>
          {item.name.toLowerCase().includes("redond") ? (
            <circle cx="48" cy="41" r="30" fill={fill} />
          ) : (
            <rect
              x="10"
              y="17"
              width="76"
              height="48"
              rx={item.name.toLowerCase().includes("oval") ? 20 : 4}
              fill={fill}
            />
          )}
          <circle cx="20" cy="26" r="3" fill={secondary} />
          <circle cx="76" cy="26" r="3" fill={secondary} />
          <circle cx="20" cy="57" r="3" fill={secondary} />
          <circle cx="76" cy="57" r="3" fill={secondary} />
        </Stroke>
      );
    if (item.kind === "chair")
      return (
        <Stroke>
          <rect x="25" y="25" width="46" height="38" rx="7" fill={fill} />
          <rect x="25" y="11" width="46" height="18" rx="5" fill={secondary} />
          <path d="M29 63v14M67 63v14" />
        </Stroke>
      );
    if (item.kind === "plant")
      return (
        <Stroke>
          <path d="M34 51h28l-4 28H38z" fill="#a36d4c" />
          {[-24, -12, 0, 12, 24].map((angle) => (
            <ellipse
              key={angle}
              cx={48 + angle * 0.55}
              cy={32 - Math.abs(angle) * 0.25}
              rx="10"
              ry="20"
              transform={`rotate(${angle} ${48 + angle * 0.55} ${32 - Math.abs(angle) * 0.25})`}
              fill={fill}
            />
          ))}
        </Stroke>
      );
    if (item.kind === "rug" || item.kind === "curtain")
      return (
        <Stroke>
          <rect x="15" y="8" width="66" height="70" rx="5" fill={fill} />
          <path d="M26 8v70M48 8v70M70 8v70" strokeDasharray="4 4" />
        </Stroke>
      );
    if (item.kind === "light")
      return (
        <Stroke>
          <path d="M31 33h34l-9-21H40z" fill={secondary} />
          <path d="M48 33v35M35 75h26" />
          <circle cx="48" cy="27" r="5" fill="#fff4b8" />
        </Stroke>
      );
    if (item.kind === "sanitary")
      return (
        <Stroke>
          <rect x="28" y="7" width="40" height="24" rx="4" fill={fill} />
          <ellipse cx="48" cy="51" rx="24" ry="27" fill={fill} />
          <ellipse cx="48" cy="49" rx="15" ry="18" fill="#b8d1d2" />
        </Stroke>
      );
    if (item.kind === "mirror")
      return (
        <Stroke>
          <rect x="25" y="5" width="46" height="74" rx="20" fill="#b8d4d7" />
          <path d="M34 19l23 45" stroke="#fff" opacity=".8" />
        </Stroke>
      );
    if (item.kind === "shelf")
      return (
        <Stroke>
          <path d="M17 12v63M79 12v63M17 28h62M17 50h62M17 72h62" />
          <rect x="21" y="15" width="14" height="12" fill={fill} />
          <rect x="42" y="31" width="18" height="18" fill={secondary} />
          <rect x="62" y="53" width="13" height="18" fill={fill} />
        </Stroke>
      );
    if (item.kind === "washer")
      return (
        <Stroke>
          <rect x="19" y="8" width="58" height="70" rx="5" fill={fill} />
          <circle cx="48" cy="49" r="20" fill="#91a9aa" />
          <circle cx="48" cy="49" r="13" fill="#d8e5e5" />
          <path d="M26 18h20M65 18h4" />
        </Stroke>
      );
    return (
      <Stroke>
        <rect x="16" y="13" width="64" height="62" rx="5" fill={fill} />
        <path d="M24 25h48M24 38h48M24 51h48" />
      </Stroke>
    );
  })();
  return (
    <>
      <svg
        viewBox="0 0 96 86"
        role="img"
        aria-label={`Miniatura de ${item.name}`}
      >
        <g {...common}>{drawing}</g>
      </svg>
      <span className="furniture-kind-icon" title={item.kind}>
        <FurnitureIcon kind={item.kind} />
      </span>
    </>
  );
});
