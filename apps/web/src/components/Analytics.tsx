import { Analytics as VercelAnalytics } from "@vercel/analytics/react";
import { useLocation } from "react-router-dom";
import { isPagesMirror } from "../lib/pagesMirror";

export function Analytics() {
  const location = useLocation();
  if (isPagesMirror) return null;
  return (
    <VercelAnalytics route={location.pathname} path={`${location.pathname}${location.search}`} />
  );
}