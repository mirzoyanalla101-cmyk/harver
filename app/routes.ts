import { index, layout, prefix, route, type RouteConfig } from "@react-router/dev/routes";

export default [
  index("routes/start.ts"),
  route("sitemap.xml", "routes/sitemap.ts"),
  route("robots.txt", "routes/robots.ts"),
  ...prefix("api/dates/:dateId", [route("map/:lang", "routes/api.map.ts"), route("taken", "routes/api.taken.ts"), route("hold", "routes/api.hold.ts")]),
  route(":lang", "routes/locale.tsx", [
    layout("routes/public.tsx", [
      index("routes/home.tsx"),
      route("events", "routes/events.tsx"),
      route("events/:slug", "routes/event.tsx"),
      route("venues", "routes/venues.tsx"),
      route("venues/:slug", "routes/venue.tsx"),
      route("artists/:slug", "routes/artist.tsx"),
      route("*", "routes/missing.tsx"),
    ]),
    route("events/:slug/seats/:dateId", "routes/seats.tsx"),
  ]),
] satisfies RouteConfig;
