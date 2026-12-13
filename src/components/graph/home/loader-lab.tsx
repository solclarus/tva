// TEMP: the loading animation on repeat, to look at. Not to be merged.
import { useEffect, useState } from "react";

import { ScreenLoader } from "../screen-loader";

export function LoaderLab() {
  // Drawn again from the start every so often: the timeline itself draws
  // only once.
  const [run, setRun] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setRun((n) => n + 1), 9600);
    return () => clearInterval(timer);
  }, []);
  return (
    <ScreenLoader
      key={run}
      fill={false}
      className="[&_.name]:hidden [&_.status]:hidden [&_.sub]:hidden"
    />
  );
}
