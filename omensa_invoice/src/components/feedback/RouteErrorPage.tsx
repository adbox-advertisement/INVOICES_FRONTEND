import { isRouteErrorResponse, Link, useRouteError } from "react-router-dom"
import { OmensaMark } from "@/components/brand/OmensaLogo"
import { Button } from "@/components/ui/button"
import { APP_ROUTES } from "@/routes/paths"

export function RouteErrorPage({ notFound = false }: { notFound?: boolean }) {
  const error = useRouteError()
  const missing = notFound || (isRouteErrorResponse(error) && error.status === 404)
  return (
    <div className="flex min-h-[70svh] flex-col items-center justify-center gap-4 px-6 text-center">
      <OmensaMark className="h-12 w-auto" />
      <h1 className="text-xl font-extrabold">{missing ? "Page not found" : "Something went wrong"}</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        {missing ? "That address doesn't match any page in Omensa Invoicing." : "This page couldn't be shown. Reload to try again; if it keeps happening, tell your administrator."}
      </p>
      <div className="flex gap-2">
        {missing ? null : <Button onClick={() => window.location.reload()}>Reload</Button>}
        <Button variant="outline" asChild>
          <Link to={APP_ROUTES.dashboard}>Go to dashboard</Link>
        </Button>
      </div>
    </div>
  )
}
