import React from 'react';

type Module<P> = { default: React.ComponentType<P> };

/**
 * React.lazy con una forma de cargar el módulo antes de montar React.
 *
 * Las páginas prerenderizadas llegan con su HTML completo. main.tsx monta con
 * createRoot, que reemplaza ese HTML. Si la página es lazy, el primer render
 * deja <main> vacío (el fallback de Suspense) mientras baja su chunk, el pie de
 * página sube hasta arriba y luego baja de golpe: PageSpeed medía CLS 0,93 en la
 * portada en celular (dic 2026). Con preload() el módulo ya está cargado cuando
 * React monta, así que el primer render pinta la página entera y no hay salto.
 */
export function preloadable<P extends object>(factory: () => Promise<Module<P>>) {
  const holder: { page: React.ComponentType<P> | null } = { page: null };
  const Lazy = React.lazy(factory);
  // createElement y no JSX: el React Compiler reescribía `<Loaded />` a partir de
  // una variable local como la etiqueta HTML <loaded>, y la página no se pintaba.
  const Component = (props: P) => React.createElement(holder.page ?? Lazy, props);
  Component.preload = () =>
    factory().then((mod) => {
      holder.page = mod.default;
    });
  return Component;
}
