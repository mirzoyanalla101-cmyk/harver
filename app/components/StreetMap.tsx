import { Box, Text } from "@chakra-ui/react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export interface Place {
  lat: number;
  lng: number;
  label: string;
  href?: string;
}

/** Street map from OpenStreetMap data. The library is only downloaded on pages that show a map. */
export function StreetMap({ places, label, height = "380px" }: { places: Place[]; label: string; height?: string | Record<string, string> }) {
  const box = useRef<HTMLDivElement>(null);
  const { t } = useTranslation();
  const [failed, setFailed] = useState(false);
  const key = JSON.stringify(places);

  useEffect(() => {
    const container = box.current;
    const list = JSON.parse(key) as Place[];
    const first = list[0];
    if (!container || !first) return;
    let stopped = false;
    let remove = () => {};
    void Promise.all([import("maplibre-gl"), import("maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url"), import("maplibre-gl/dist/maplibre-gl.css")])
      .then(([lib, worker]) => {
        if (stopped) return;
        lib.setWorkerUrl(worker.default);
        const map = new lib.Map({ container, style: "https://tiles.openfreemap.org/styles/positron", center: [first.lng, first.lat], zoom: 14, cooperativeGestures: true });
        remove = () => map.remove();
        map.addControl(new lib.NavigationControl({ showCompass: false }));
        map.on("error", () => {
          if (!map.isStyleLoaded()) setFailed(true);
        });
        const bounds = new lib.LngLatBounds();
        for (const place of list) {
          const pin = document.createElement(place.href ? "a" : "div");
          if (place.href) pin.setAttribute("href", place.href);
          pin.className = "hraver-pin";
          pin.textContent = place.label;
          new lib.Marker({ element: pin, anchor: "bottom" }).setLngLat([place.lng, place.lat]).addTo(map);
          bounds.extend([place.lng, place.lat]);
        }
        if (list.length > 1) map.fitBounds(bounds, { padding: 80, maxZoom: 14, duration: 0 });
      })
      .catch(() => setFailed(true));
    return () => {
      stopped = true;
      remove();
    };
  }, [key]);

  return (
    <Box
      position="relative"
      h={height}
      borderRadius="card"
      overflow="hidden"
      bg="lilacDeep"
      css={{
        "& .hraver-pin": {
          background: "ink",
          color: "white",
          fontWeight: 650,
          fontSize: "14px",
          padding: "8px 14px",
          borderRadius: "18px 18px 4px 4px",
          whiteSpace: "nowrap",
          textDecoration: "none",
        },
        "& a.hraver-pin:hover": { background: "cobalt" },
      }}
    >
      {/* Sized, not positioned: the library sets its own "position" on this element. */}
      <Box ref={box} role="region" aria-label={label} w="full" h="full" />
      {failed && (
        <Text position="absolute" inset="auto 16px 16px" bg="white" p={3} borderRadius="control">
          {t("venue.mapError")}
        </Text>
      )}
    </Box>
  );
}
