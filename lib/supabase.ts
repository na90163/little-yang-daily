import { createClient } from "@supabase/supabase-js";

const projectId = "lturcovhpcywsqyebzab";
const key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx0dXJjb3ZocGN5d3NxeWViemFiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5OTU2NTIsImV4cCI6MjExMjU3MTY1Mn0.OZyFS1x7RPiebEJxYX1HWH62Mx69L03cGoZM96niF1c";

export const supabase = createClient(`https://${projectId}.supabase.co`, key, {
  auth: {
    storage: typeof window !== "undefined" ? window.sessionStorage : undefined,
    persistSession: true,
  },
});
