import { lazy, Suspense, type ComponentType } from "react";
export default function dynamic<P extends object>(f: () => Promise<{ default: ComponentType<P> }>) { const C = lazy(f) as unknown as ComponentType<P>; return (p: P) => <Suspense fallback={null}><C {...p} /></Suspense>; }
