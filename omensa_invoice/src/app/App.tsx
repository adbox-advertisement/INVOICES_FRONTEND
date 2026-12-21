import { QueryClientProvider } from "@tanstack/react-query"
import { useState } from "react"
import { RouterProvider } from "react-router-dom"
import { Toaster } from "sonner"
import { EnvironmentBadge } from "@/components/feedback/EnvironmentBadge"
import { useTheme } from "@/lib/theme"
import { createAppRouter } from "@/routes/router"
import { createQueryClient } from "./query-client"

export function App() {
  const [queryClient] = useState(createQueryClient)
  const [router] = useState(createAppRouter)
  const { choice } = useTheme()
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <EnvironmentBadge />
      <Toaster position="bottom-center" theme={choice} richColors closeButton toastOptions={{ style: { fontFamily: "Montserrat, sans-serif", fontWeight: 600 } }} />
    </QueryClientProvider>
  )
}
