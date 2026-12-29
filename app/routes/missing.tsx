import { data } from "react-router";

export function loader() {
  throw data(null, { status: 404 });
}

/** Never shown: the loader always answers 404 and the error screen takes over. */
export default function Missing() {
  return null;
}
