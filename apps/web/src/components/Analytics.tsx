import { Analytics as VercelAnalytics } from "@vercel/analytics/react";
import { useLocation } from "react-router-dom";

export function Analytics() {
  const location = useLocation();
  return (
    <VercelAnalytics route={location.pathname} path={`${location.pathname}${location.search}`} />
  );
}