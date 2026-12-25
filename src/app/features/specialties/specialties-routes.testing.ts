/**
 * Descarga antes de las pruebas de rutas todo lo que la app carga en diferido.
 *
 * Sin esto, la primera prueba de cada archivo paga esa carga dentro de su límite de tiempo y falla
 * de forma intermitente cuando la suite completa ocupa la máquina.
 */
export async function preloadSpecialtyRoutes(): Promise<void> {
  await Promise.all([
    import('@layout/main-layout/main-layout'),
    import('./branches-page'),
    import('./branch-page'),
    import('./specialty-page'),
    import('./data/cubs/cubs.catalog'),
    import('./data/scouts/scouts.catalog'),
  ]);
}
