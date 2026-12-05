import { ImageResponse } from "next/og"
import { SITE_NAME } from "@/lib/site"
import { getRequestDictionary } from "@/i18n/server"

export async function GET() {
  const { dict } = await getRequestDictionary()
  const m = dict.meta

  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        alignItems: "center",
        justifyContent: "space-between",
        padding: 64,
        background: "#121216",
        color: "#f4f4f7",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", width: 520 }}>
        <div
          style={{
            display: "flex",
            fontSize: 25,
            color: "#ff3270",
            marginBottom: 36,
          }}
        >
          {SITE_NAME}
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontSize: 72,
            fontWeight: 700,
            lineHeight: 1.05,
            letterSpacing: -4,
          }}
        >
          <span>{m.socialCardLine1}</span>
          <span>{m.socialCardLine2}</span>
        </div>
        <div
          style={{
            display: "flex",
            color: "#b7b7c4",
            fontSize: 25,
            marginTop: 32,
          }}
        >
          {m.socialCardTags}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          width: 498,
          height: 402,
          position: "relative",
          background: "#1a1a20",
          border: "2px solid #34343e",
        }}
      >
        <div
          style={{
            display: "flex",
            position: "absolute",
            left: 20,
            top: 16,
            fontSize: 20,
          }}
        >
          ● &nbsp; Board 1
        </div>
        <div
          style={{
            display: "flex",
            position: "absolute",
            left: 20,
            right: 20,
            top: 54,
            bottom: 56,
            background: "#f4f4f7",
          }}
        >
          <div
            style={{
              display: "flex",
              position: "absolute",
              left: 42,
              top: 65,
              width: 196,
              height: 112,
              background: "#ff3270",
            }}
          />
          <div
            style={{
              display: "flex",
              position: "absolute",
              left: 294,
              top: 40,
              width: 104,
              height: 104,
              borderRadius: 52,
              background: "#31efb8",
            }}
          />
          <div
            style={{
              display: "flex",
              position: "absolute",
              left: 42,
              top: 204,
              color: "#121216",
              fontWeight: 700,
              fontSize: 36,
            }}
          >
            {m.socialCardSample}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            position: "absolute",
            left: 20,
            bottom: 15,
            color: "#b7b7c4",
            fontSize: 19,
          }}
        >
          {m.socialCardTools}
        </div>
      </div>
    </div>,
    { width: 1200, height: 630 },
  )
}
