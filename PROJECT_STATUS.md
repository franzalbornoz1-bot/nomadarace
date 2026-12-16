# Nómada Race — estado del proyecto

Actualizado: 13 de diciembre de 2026, America/Santiago.

## Objetivo y alcance
Primera entrega: Google OAuth real, propietario superadministrador, dashboard privado y autorización/revocación de administradores. No avanzar al comprador hasta validar dos sesiones reales. Producción y Fotop deben mantenerse operativos.

## Auditoría
- Carpeta original: main local 9137afc; origin/main local estaba desactualizado. Consulta remota: main 663ee55 y laboratorio 0c4b384. No se modificó main ni se publicaron sus commits locales.
- La referencia interna refs/codex/turn-diffs/captures/.../base está dañada en la carpeta original e impide fetch. Se conservó sin borrar referencias; se clonó feature/nomada-fotos-lab en fotos-lab para trabajar aisladamente.
- Rama remota existente recuperada; incluye un prototipo OAuth y dos migraciones de lista de acceso. No tenía dashboard de gestión real.
- Versiones instaladas: Next 15.5.25, React 19.2.8, TypeScript 5.9.3, Tailwind 3.4.19; Supabase SSR 0.12.7 y JS 2.119.2 (MIT). Node local 24.19.0, pnpm 11.25.0, Git 2.56.0. Vercel usa Node 24.x.
- GitHub CLI, Vercel CLI y Docker no están en PATH; Python apunta al alias de Windows sin intérprete ejecutable. No se instalaron componentes del worker porque pertenecen a fases posteriores. Supabase CLI disponible mediante npx.
- El script lint existente usa next lint, no disponible en esta versión; se ejecutó TypeScript directamente y next build.
- Sitio público, calendario 2026/2027, blog, contacto, SEO y enlaces Fotop se conservan. Las interfaces administrativas antiguas del componente público son demos con cifras ficticias y siguen bloqueadas por middleware.
- Workflow BlueHosting solo manual. No se ejecutó. Capacidad, plan, SSH, Python y procesos persistentes de BlueHosting aún no verificados.
- Vercel existente nomada-race: prj_RwIEQnKkU5wKqMMLxmvpWLqYOsjN, equipo nomada5. Última producción observada READY. Preview protegido por Vercel Authentication, sin desactivar dicha protección.
- Historial de la rama lab en Vercel: último Preview previo READY, commit 0c4b384. URL histórica existente; acceso anónimo limitado por protección.

## Infraestructura de desarrollo
- Proyecto Supabase nuevo nomada-race-dev, ijizlwmwcudqnhyxqito, región sa-east-1, ACTIVE_HEALTHY. Cotización $0/mes y uso de plan gratuito autorizado por propietario.
- Proyecto antiguo nomadarace qnqbgxkonokqwsigpnan INACTIVE; no se modificó.
- Variables Vercel limitadas a Preview y a feature/nomada-fotos-lab: NOMADA_PORTAL_ENABLED, NEXT_PUBLIC_APP_URL, NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Ninguna variable de producción modificada.
- .env.local ignorado y .env.example sin valores secretos. No se usa service_role en esta fase.
- Google configurado por propietario; se comprobó proveedor inicialmente desactivado, se activó y API /auth/v1/settings confirmó google=true.
- Callback Google: https://ijizlwmwcudqnhyxqito.supabase.co/auth/v1/callback.
- Retornos Supabase exactos: http://localhost:3000/home-2/fotografo/callback y https://nomada-race-git-feature-nomada-fotos-lab-nomada5.vercel.app/home-2/fotografo/callback. Site URL apunta al Preview de rama.

## Cambios
- /home-2 redirige al nuevo /home-2/panel, sin la antigua contraseña compartida.
- Middleware deshabilita laboratorio en VERCEL_ENV=production o sin activación explícita. Noindex y no-store en rutas del portal; noindex en Preview.
- Google OAuth PKCE, cookies HttpOnly/SameSite=Lax/Secure en despliegue, intercambio de código en servidor y renovación en middleware.
- Guard reutilizable valida identidad Google confirmada y membresía activa desde servidor en páginas y acciones.
- Dashboard usa conteo real de usuarios para superadministrador y estados explícitos para funcionalidades aún pendientes.
- /home-2/panel/usuarios permite autorizar, cambiar perfil y activar/desactivar. Administradores no tienen acceso. Propietario y edición del propio acceso protegidos también en SQL.
- RLS y privilegios mínimos: sin escritura directa a tablas, mutaciones mediante funciones privadas con control de autorización y wrappers públicos invoker. Membresías consultadas en vivo, sin roles editables en user_metadata.
- UUID, fechas y último acceso en portal_members; audit_logs registra accesos y cambios de miembros. Migraciones locales sincronizadas con versiones remotas.
- Pantallas simuladas de carga excluidas del flujo; todavía no se implementa almacenamiento ni carga real.

## Validación
- Instalación frozen-lockfile: correcta, políticas de dependencias aprobadas por pnpm.
- TypeScript --noEmit: correcto.
- Next build: correcto, 80 páginas generadas; rutas del panel dinámicas.
- HTTP local: / responde 200; panel y usuarios redirigen al login sin sesión; login 200; inicio OAuth redirige a Supabase y establece cookie PKCE; /admin continúa 404; portal tiene noindex y no-store.
- supabase/tests/portal_access.sql: PASS en dev, dentro de transacción revertida. Verifica propietario, administrador sin escalamiento, rechazo de escritura directa, revocación, usuario no autorizado y anónimo.
- Supabase security advisors después de separar funciones privadas: sin alertas.
- NO se ha validado aún inicio Google completo del propietario ni del segundo usuario. No declarar primera entrega completada hasta hacerlo.

## Pendientes
1. Publicar commits exclusivamente a la rama lab y comprobar Preview READY.
2. Login real del propietario; autorizar segundo correo desde dashboard; login Google de segundo usuario y comprobación de restricciones.
3. Comprobar logout, persistencia/renovación y rechazo tras revocación con sesiones reales.
4. Auditoría de infraestructura BlueHosting y definición de R2/worker antes de fase fotografías.
5. Fases siguientes: eventos, carga y procesamiento, OCR con revisión de licencias y medición en fotos reales. Comprador y pagos quedan posteriores.

## Producción
Sin despliegues, promociones, cambios de secretos, cambios de base de datos ni cambios de dominio de producción.

## Entrega publicada
- Commit de implementación: 681e3ed123b7ac961905ae6a74930a59c069541d.
- Rama remota: feature/nomada-fotos-lab (push correcto).
- Preview creado por GitHub/Vercel: dpl_AzFwpRZDA44Rxzmmon3HUzAgvNgU, inicialmente QUEUED.
- URL de build: https://nomada-race-hdwz0n5at-nomada5.vercel.app.
- Segunda cuenta indicada por propietario: juegosfranz@gmail.com. Aún no autorizada; se probará la autorización desde dashboard tras login del propietario.
- Pendiente login real y comprobación final de dos cuentas. Los tests SQL no sustituyen esa validación.
- Resultado final del despliegue 681e3ed: READY, 52 segundos de compilación, Preview, sin errores de alias.
- Validación posterior a pruebas SQL: solo 1 miembro (propietario), 0 usuarios autenticados y 0 entradas de auditoría. Fixtures revertidas correctamente.

## Validación real del propietario
- Google OAuth completado en Preview con franzalbornoz1@gmail.com: acceso como Superadministrador correcto.
- Dashboard privado mostró 1 usuario autorizado, obtenido desde base de datos.
- Se autorizó juegosfranz@gmail.com como Administrador mediante el formulario del dashboard. Confirmación visible: Usuario actualizado, cuenta activa y rol Administrador.
- Recarga de la página de usuarios conservó la sesión y la autorización guardada.
- Cerrar sesión funcionó. Navegación directa posterior a /home-2/panel/usuarios redirigió al login.
- Pendiente login Google real de juegosfranz@gmail.com y validación de restricciones desde su sesión.
- Commit d3dc714: Google solicita selección explícita de cuenta (prompt=select_account). TypeScript correcto. Corrige la reutilización automática de la cuenta del propietario al probar un segundo administrador.
- Auditoría real confirma acciones session.login y member.saved; la autorización se realizó mediante el dashboard, sin editar Supabase manualmente.
- Google Auth Platform permanece en modo Prueba. Se guardaron y verificaron ambos correos como usuarios de prueba: franzalbornoz1@gmail.com y juegosfranz@gmail.com. No se publicó la aplicación OAuth.

## Anexo del propietario y arquitectura aceptada
Estado vigente (prevalece sobre las notas históricas anteriores): propietario Google validado; segundo administrador autorizado en dashboard; inicio real y restricciones de la segunda cuenta pendientes. Preview d3dc714 READY.

Intervenciones inmediatas ya comprobadas: acceso GitHub al repositorio y push de rama lab; acceso Vercel al proyecto existente y Preview; proyecto gratuito Supabase dev creado y migraciones verificadas; Google OAuth del propietario comprobado de extremo a extremo. No es necesario repetir estas autorizaciones mientras sigan vigentes.

Intervenciones pendientes:
- Google: completar en Chrome el ingreso privado de juegosfranz@gmail.com para validar su sesión de administrador. No solicitar contraseñas por chat.
- BlueHosting (alta): identificar plan contratado, tipo de servidor, disco y transferencia, inodos, CPU/RAM, SSH, permisos de instalación, Python/Docker, procesos persistentes y políticas de almacenamiento masivo. Worker sujeto a esta validación.
- Cloudflare (alta, cuando corresponda): cuenta y autorización R2. No se ha creado ni probado bucket. Originales privados, URLs firmadas y credenciales limitadas al bucket dev.
- Mercado Pago Developers (posterior): autorización de aplicación y credenciales de prueba cuando llegue la fase comercial.

Arquitectura propuesta: Vercel/Next.js + GitHub; Supabase PostgreSQL/Auth + Google; R2 para fotografías; BlueHosting para worker sujeto a capacidad; PaddleOCR/OpenCV para dorsales; Python/Pillow/Sharp para variantes; modelo facial comercialmente autorizado + pgvector solo en etapa futura; Mercado Pago para pagos posteriores.

Herramientas: Git y Node comprobados; pnpm operativo; Supabase CLI ejecutada mediante npx. GitHub/Vercel se operan por conectores y Git. GitHub CLI y Vercel CLI no disponibles en PATH; Docker no detectado y Python sin intérprete operativo. Instalarlos solo al requerirse en su fase. VS Code opcional, sin comprobación ni instalación por ahora.

Costos del anexo son estimaciones del propietario, no cotizaciones verificadas. Solo se verificó la cotización Supabase dev de $0/mes al crear el proyecto. Antes del lanzamiento: verificar plan/condiciones comerciales de Vercel (incluido Hobby), cuotas y facturación de Supabase/R2, costos de hosting/worker y comisiones Mercado Pago. No asumir costo cero de operación comercial. No se contrataron servicios pagados.

Licencias: SDK Supabase instalado MIT. OCR, OpenCV, Pillow, Sharp, pesos preentrenados y reconocimiento facial se revisarán en sus versiones exactas antes de incorporarlos; no se considera aprobada una licencia comercial de modelo por la licencia del código del repositorio.

## Ambiente principal actualizado por instrucción del propietario
Se centraliza el trabajo en develop y en el proyecto independiente Vercel nomada-race-dev (prj_wHEWhcewrEBSpozgN1Y9PJheEe91). URL principal: https://nomada-race-dev.vercel.app/home-2. El sitio público nomada-race y main permanecen sin cambios.
- Se integró el portal de feature/nomada-fotos-lab sobre develop, preservando los cambios recientes de develop al sitio público.
- Variables configuradas solo en nomada-race-dev, con NOMADA_APP_ENV=development y Supabase ijizlwmwcudqnhyxqito. La ranura principal de ese proyecto lleva etiqueta Production en Vercel; es el sitio de desarrollo solicitado, no www.nomadarace.cl.
- portalEnabled permite esa ranura solo con activación explícita, ambiente development e ID exacto del proyecto dev. El proyecto público en ranura production sigue bloqueado.
- Noindex en todo el proyecto dev y robots.txt con disallow /. Autenticación Google y RLS continúan siendo la protección real del portal.
- Site URL Supabase actualizado a https://nomada-race-dev.vercel.app. Retornos exactos nuevos para este dominio y nomada-race-dev-git-develop-nomada5.vercel.app; se conserva localhost y la URL lab histórica durante la transición.
- El callback Google hacia Supabase no cambia, por lo que no hace falta crear otro Client Secret.
- Dominio personalizado dev descubierto y verificado en Vercel: develop.nomadarace.cl. Este es el dominio principal de trabajo vigente; nomada-race-dev.vercel.app queda como alias.
- Se corrigió Branch Tracking del proyecto independiente nomada-race-dev: main -> develop, verificado tras recargar configuración. El proyecto público nomada-race no se modificó.
- Site URL y NEXT_PUBLIC_APP_URL apuntan a https://develop.nomadarace.cl. Callback exacto adicional registrado en Supabase: https://develop.nomadarace.cl/home-2/fotografo/callback (5 retornos permitidos en total).
- Prueba de aislamiento portalEnabled: PASS para proyecto dev explícito; rechazo del proyecto público en production, rechazo sin activación; Preview explícito permitido.
- TypeScript y Next build correctos después de integrar develop.
- Despliegue develop ce4bf28 READY: dpl_3K4qkN6in93331qZFLxJ6cWteM1q, aliases dev asignados correctamente. Proyecto público continúa en dpl_2Gi64GjbcAs3GuDQeRxFAMKGitZG, main 663ee55.
- Verificación HTTP en nomada-race-dev.vercel.app: login 200, panel sin sesión 307 al login, OAuth 307 a Supabase; robots.txt Disallow: / y X-Robots-Tag noindex en dev.
- Bloqueo DNS descubierto: develop.nomadarace.cl devuelve ENOTFOUND. Vercel confirma dominio asociado/verified, pero DNS misconfigured=true, sin A ni CNAME. Nameservers externos ns1/ns2/ns3.dnsmisitio.net.
- Registro recomendado por Vercel: CNAME develop -> 2c6af38973b5d2d4.vercel-dns-017.com. No cambiar apex, www, MX ni nameservers.
- Panel de hosting abierto en https://panel.bluehosting.host/clientarea.php; requiere login privado y reCAPTCHA del propietario. Pendiente acceso para configurar únicamente ese CNAME y comprobar propagación/TLS.
- Mientras se resuelve DNS, usar https://nomada-race-dev.vercel.app/home-2/fotografo/login. Los retornos de este alias ya están permitidos en Supabase.

## Identidad en Google OAuth
Por solicitud del propietario se actualizó Google Auth Platform > Información de marca > Nombre de la aplicación a Nómada Race. Google confirmó: Se guardaron los cambios de marca. La app permanece en Prueba.
El dominio técnico ijizlwmwcudqnhyxqito.supabase.co mostrado por Google corresponde al host de autenticación/callback, no al nombre del sitio Next.js. El cambio de nombre no garantiza ocultarlo en modo Prueba. Branding/verificación Google y dominio personalizado Supabase son opciones distintas; no se contrató dominio Auth personalizado ni plan pagado.

## Home del fotógrafo y primeros pasos de álbumes
- Logo gráfico existente nomada-race-wordmark-night.png reutilizado en navegación y login, en lugar del texto de marca.
- Home: Hola [parte anterior al @]. Bienvenido a tu portal de fotógrafo. Dos caminos principales: Crear álbum nuevo / Cargar fotos nuevas.
- Crear álbum: formulario con nombre obligatorio, fecha, ubicación y descripción opcionales; guarda borrador real en Supabase dev y redirige al álbum seleccionado.
- Cargar fotos: lista real de álbumes, selección y estado vacío con acceso a crear el primero. La recepción de archivos continúa pendiente de almacenamiento privado y se indica explícitamente; no hay cargas simuladas.
- Tabla albums con UUID, fechas, creador, restricciones, índices y RLS. Admin/superadmin activos pueden leer y crear borradores; sin permisos de eliminación ni acceso anónimo. Migración 20261213210810 aplicada solo a Supabase dev.
- Pruebas: TypeScript y Next build correctos. supabase/tests/albums.sql PASS en transacción revertida: creación/lectura admin, eliminación rechazada, usuario no autorizado y anónimo rechazados.
- Asesor de seguridad sin incidencias específicas de albums; aviso de protección de contraseñas filtradas desactivada corresponde a Auth (flujo actual solo Google): https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection.
- Archivos: panel/page.tsx, panel/layout.tsx, fotografo/login/page.tsx; rutas panel/albumes/nuevo y panel/cargar; migración y test albums.
- Commit funcional 867475d7b6519cb52df8163ebe4cbfc179dcbd46 publicado en develop. Despliegue solicitado explícitamente al proyecto nomada-race-dev: dpl_4hQJukaCWqxwG26cZK9gT32V1jkV; Git webhook no había iniciado un nuevo despliegue al consultar historial. Sitio público sin cambios.
- Despliegue 867475d READY (dpl_4hQJukaCWqxwG26cZK9gT32V1jkV). Navegador validó logo, Hola franzalbornoz1, bienvenida y dos caminos.
- Prueba UI real: estado vacío de álbumes; creación de un álbum temporal mediante formulario; confirmación de borrador guardado; redirección al paso de carga; álbum visible en selector de existentes. El registro temporal de prueba 13e25886-9738-47d4-8a46-16111223288c permanece: la confirmación de eliminación fue cancelada por el cliente y no se ejecutó el DELETE. Nombre visible: Prueba temporal Codex 867475d. Limpieza pendiente.
- Carga real de archivos aún no habilitada; el paso de destino informa que falta almacenamiento privado.


## Separación de home público y home privado
Instrucción aclarada por propietario: / conserva el home público existente. La bienvenida y los caminos Crear álbum/Cargar fotos pertenecen exclusivamente a /home-2/panel, después del login autorizado.
Se agrega Acceso fotógrafos en cabecera pública de escritorio y menú móvil del proyecto dev, enlazando exactamente a https://nomada-race-dev.vercel.app/home-2/fotografo/login. Visible solo con NEXT_PUBLIC_PHOTOGRAPHER_PORTAL_ENABLED=true, configurada únicamente en nomada-race-dev. Sin cambios en contenido del home público, reglas de sesión ni despliegues del proyecto público.
- Commit bfea7be publicado en develop. Despliegue dev dpl_G6JYiKed9XW5duqAQoaEkBLnizUX READY.
- Navegador confirmó que / mantiene TU FOTO YA ESTÁ LISTA, Revive la carrera y enlaces Fotop. Acceso fotógrafos visible en cabecera; clic llevó exactamente a /home-2/fotografo/login con logo y Continuar con Google. Compilación completa correcta. Producción pública intacta.

## Recorrido completo de álbumes
- Inicio privado -> Crear álbum -> ficha de revisión -> Preparar carga. La creación ahora lleva a la ficha con confirmación real.
- Mis álbumes: listado real con búsqueda por nombre, paginación de 12, estados vacíos y enlaces a cada ficha.
- Ficha: fecha en español, ubicación, descripción, estado Borrador/Privado, edición y acceso a carga.
- Editar: formulario precargado, datos preservados ante error, botón Guardando, permisos en servidor y base. Control de versión updated_at impide sobrescribir cambios concurrentes.
- Cargar fotos: selección mediante el listado con accion=cargar; consulta de álbum por ID directamente, sin límite de los 200 primeros álbumes. Destino seleccionado, enlace de vuelta a ficha y estado explícito de almacenamiento pendiente. No se implementó ni simuló transferencia de archivos.
- Formularios de creación/edición compartidos, validación exacta de fechas y límites en servidor. IDs inválidos y álbumes inexistentes tienen estado claro; errores de consulta pueden reintentarse.
- Migración dev 20261213212520: UPDATE limitado a columnas title,event_date,location,description; RLS solo operadores activos; updated_at generado por trigger. No se otorgan cambios de creador/estado ni eliminación.
- Pruebas: TypeScript/Next build correctos; validación de fechas imposibles y límites PASS; SQL de edición en transacción revertida PASS para admin, rechazo de versión obsoleta, columnas protegidas, usuario no autorizado y anónimo. Sin nuevos datos de prueba persistentes.
- Home público y acceso Google se conservan. Comprador y producción quedan fuera del alcance.
- Commit a6d9277 publicado en develop. Vercel dev dpl_DagkXSdPjApeiT4QVHzraUQriDhK READY.
- Prueba real en navegador: listado -> ficha -> editar descripción -> Guardando -> confirmación y ficha actualizada -> formulario recargado con dato persistido -> restauración del dato original -> preparación de carga del mismo álbum. Sin crear nuevos registros de prueba ni eliminar datos.
- Navegador comprobó búsqueda sin resultados con enlace Limpiar y ficha inexistente con mensaje Álbum no disponible. Pestaña final en Mis álbumes.
- Asesor Supabase no mostró nuevas incidencias de esquema; sigue el aviso previo de protección de contraseñas filtradas en Auth (documentado anteriormente).

## Sección Álbumes y vista interna
- Navegación y listado renombrados a Álbumes para hacer explícita la sección de todas las coberturas creadas.
- Cada álbum tiene vista interna con navegación Datos del álbum / Fotografías, cabecera con nombre, fecha y hora, y estado privado/borrador.
- Nombre, fecha, hora de inicio, ubicación y descripción editables. Hora opcional HH:mm, local del evento en Chile, guardada como time sin convertir a UTC; visible en lista, ficha y preparación de carga.
- Migración dev 20261213213120 agrega event_time con límite menor que 24:00 y permiso de edición de esa columna para miembros activos bajo RLS existente.
- Fotografías contiene acceso a Cargar fotos y estado de integración pendiente. No hay botones de eliminación simulada: originales solo superadmin según requisitos; administración de archivos y confirmación de eliminación se habilitarán tras conectar almacenamiento privado.
- Pruebas SQL en transacción revertida: hora creada y editada por admin; 24:00 rechazada. Validación cliente/servidor: 00:00 y 23:59 válidas; 24:00, minutos inválidos rechazados; hora vacía permitida. TypeScript correcto.
- Home público y producción permanecen intactos.
- Commit 66219a8 publicado en develop; despliegue dpl_3nRBJFcQG2F3SA5CcaArVrSGNDG5 READY; compilación completa correcta.
- Navegador verificó Álbumes en menú y título, vista interna Datos/Fotografías, campo Hora de inicio, guardado de 08:30 y persistencia al reabrir edición. Se restauró la hora vacía del álbum temporal existente al terminar. Fotografías muestra Cargar fotos y explica almacenamiento/eliminación pendientes de activación.

## Auditoría real de BlueHosting (solo lectura)
Comprobado tras login del propietario en área de clientes y cPanel. Servicio asociado a nomadarace.cl: Web Hosting Emprendedores — Plan Emprendedores FULL. Esta es la denominación comprobada del contrato; no confundir con planes Empresa/VPS publicados comercialmente.
- Plataforma: hosting con IP compartida, servidor blue140, paquete plan3blue; Linux x86_64, cPanel 134.0 build 78, Apache 2.4.72, MariaDB 10.6.28.
- Cuotas de cuenta mostradas: memoria física 2 GB; CPU 100%; archivos/inodos 200.000 (727 usados al revisar); I/O 5 MB/s; IOPS 1.024; procesos entrantes 35; procesos totales 175.
- Disco: 13,93 MB usados, cuota mostrada ilimitada. Transferencia: 1,02 MB usados, cuota mostrada ilimitada. Ilimitado no acredita autorización de archivo fotográfico masivo ni capacidad física infinita; pendiente confirmar condiciones de uso y backups con proveedor.
- Información global del servidor: /home al 95% y /backup al 85% con advertencias. Son ocupaciones compartidas del servidor, no consumo de la cuenta. Consultar a soporte margen físico y política aplicable antes de cargas masivas.
- Herramientas visibles: FTP, administrador de archivos, privacidad de directorios, backups, cron, PostgreSQL, PHP, Node.js y Application Manager/Phusion Passenger (sin apps registradas). No se crearon aplicaciones ni cuentas ni se modificó ninguna configuración.
- SSH daemon figura activo a nivel servidor; esto NO confirma que la cuenta tenga shell autorizado. No hay acceso SSH/Terminal ni selector Python visibles en el menú revisado; Python, Docker, instalación de paquetes y procesos persistentes siguen sin probarse.
- Conclusión provisional: evaluar piloto de almacenamiento con límites si proveedor autoriza el uso y se implementa carga/descarga privada; no aprobar todavía almacenamiento comercial masivo ni worker PaddleOCR sobre esta cuenta. 2 GB de RAM y cuotas compartidas requieren medición y permiso explícito del proveedor para procesamiento intensivo. R2 no contratado.

## Piloto de carga de fotos en BlueHosting

- Álbum privado «Álbum de ejemplo — Nómada Race» creado en Supabase dev. ID `9ae6b20a-666a-4d34-a6ee-80e2929aca2b`. Accesos en Cargar fotos y en la pestaña Fotografías de la ficha del álbum.
- Receptor HTTPS en un dominio temporal de cPanel. Compatible con PHP 7.4, la versión asignada por BlueHosting. La separación de versiones por dominio está deshabilitada en el plan actual.
- Carga directa desde el navegador, con autorización efímera emitida por el portal tras validar sesión y acceso de Supabase. Originales y metadatos del piloto en el directorio privado `~/nomada-fotos-piloto`. La lectura usa permisos que vencen en 5 minutos y las respuestas no se almacenan en caché.
- Límite del piloto de 20 imágenes JPG, PNG o WebP de hasta 12 MiB cada una. Alcance de un solo álbum, con gestión de eliminación y capacidad para cargas masivas pendientes.
- Archivos principales `ops/bluehosting/pilot.php`, `lib/photo-pilot.ts`, `app/home-2/panel/fotos/autorizar/route.ts`, `components/pilot-photo-upload.tsx` y `components/pilot-album-photos.tsx`.
- Configuración y clave sensible guardadas solo en `nomada-race-dev`. Sin contratación de servicios. Receptor probado por HTTPS: GET anónimo rechazado con 403 y preflight del alias dev aprobado con 204.
- Se agregó solo el CNAME `develop.nomadarace.cl` en cPanel, con destino `2c6af38973b5d2d4.vercel-dns-017.com`. Resolución pública correcta, Vercel sin errores de DNS, HTTPS 200 para login y Google OAuth real del propietario verificado en el subdominio canónico. El alias `nomada-race-dev.vercel.app` sigue disponible.
- Commit `6da21ca` en `develop`. Despliegue `dpl_6voYm5yg9keEoxAMoVQcbojVzDam` en estado READY. Compilación, lint y tipos correctos.
- Prueba real en Chrome con la cuenta propietaria: carga de `nomada-race-mark-light.png` desde el formulario del alias, mensaje «1 foto guardada», recarga y lectura privada de la imagen de 1351 × 1164 px. La misma foto persiste y se visualiza después del login Google en `develop.nomadarace.cl`. Se dejó esa imagen de marca como muestra.
- Uso masivo, eliminación y medición sostenida de capacidad quedan pendientes. El piloto no modifica el proyecto Vercel del sitio público ni la rama principal.

## Selección y eliminación de fotos

- La pestaña Fotografías de los álbumes conectados muestra casillas individuales, Seleccionar todas, contador y confirmación de eliminación para el superadministrador. El límite de álbumes conectados del piloto sigue definido por configuración.
- La acción confirma el rol y el acceso al álbum en servidor. BlueHosting mueve las fotos a un archivo privado por UUID y deja de servirlas. Las operaciones se pueden reintentar y la interfaz informa fallos parciales. Límite de 20 fotos visibles y 40 entre visibles y archivadas. La recuperación se puede gestionar en BlueHosting.
- Compilación Next.js y TypeScript correctos. Receptor actualizado en el dominio temporal de desarrollo. GET y POST sin permiso rechazados con 403.
- Commit `3de77c9`, Vercel `dpl_2Y9GEY2vyg4jZYeUYCXwK9gkZiP6` (READY). En develop.nomadarace.cl se comprobó seleccionar las tres fotos, desmarcarlas, eliminar únicamente un PNG sintético, ver la confirmación y recargar con las otras dos fotos visibles.

## Galería pública de ejemplo en desarrollo

- La home pública de desarrollo incluye un aviso con enlace a /fotos/album-de-ejemplo-nomada-race. Solo se publica el álbum de ejemplo identificado explícitamente en el servidor.
- La galería no pide sesión y recibe únicamente JPEG de hasta 640 px, con compresión y marca Nómada Race integrada por el receptor de BlueHosting. Se conserva el original privado, sin incluir su URL ni permiso de lectura en la respuesta pública.
- Se desactiva el menú contextual de las tarjetas, el arrastre y el guardado por pulsación larga donde el navegador lo permite. Las vistas y capturas siguen siendo copiables por otros medios.
- Commit 590345f, Vercel dpl_469jFYnUtaxBnEbwht8eCcEs8E6U en READY. Se confirmó sin sesión la home 200 con enlace, galería 200, JPEG de 427 × 640 y 640 × 551, ID inexistente 404 y ausencia de URLs o permisos de originales en el HTML. Navegación desde la home, marca visible, clic secundario y diseño de una columna verificados en Chrome. La pulsación larga se configuró y no se probó en un teléfono físico.

## Acceso con usuario y contraseña en desarrollo

- Se agrega un formulario para Chris con validación mediante Supabase Auth. La cuenta interna usa el rol Administrador. La contraseña se configura en el panel de Supabase y no está en el código.

## Ventas y Mercado Pago de prueba

- El portal de desarrollo tiene el informe Ventas con pedidos pagados, fotos vendidas e ingresos brutos por mes en horario de Chile. Los pedidos reembolsados se excluyen y los de prueba se mantienen separados.
- Precio de prueba aprobado: $3.000 CLP por foto. La preferencia de Checkout Pro usa el precio de servidor. El webhook valida firma y confirma el pago consultando la API de Mercado Pago.
- Pendiente configurar credenciales de prueba y probar pago y notificación con cuentas de prueba. Entrega de originales y cobros reales quedan por integrar.

## Galería pública de desarrollo · 15 diciembre 2026
- Cuadrícula de dos a cuatro columnas, ampliación de la vista con marca de agua, selección directa y total fijo. Sin reconocimiento facial. TypeScript y git diff --check correctos. Despliegue automático desde develop. Pago de prueba pendiente de credenciales.
- El álbum utiliza PublicHeader de la portada con menú móvil y selector de tema. TypeScript y git diff --check correctos.
- El carrito del álbum solo vive en memoria durante la visita. Se ignoran selecciones anteriores y se reinicia al restaurar desde caché del navegador. TypeScript y git diff --check correctos.

## Catálogo de desarrollo
- /fotos desde Inicio. Filtros de nombre, mes y lugar. El panel controla catalog_visible. Migración 20261215190000 aplicada en Supabase dev. RLS anónima comprobada con una ficha visible de dos y descripción inaccesible. TypeScript correcto. Solo el piloto tiene galería y portada fotográfica. Retirar la ficha no revoca el enlace directo.

## Portadas de álbum en desarrollo
- Alta y edición con recorte central, vista previa, 640 px y WebP de hasta 120 KB. Catálogo e Inicio usan enlaces temporales. Migración 20261215200000 aplicada en desarrollo. Sharp ya instalado, fijado como dependencia directa. TypeScript y diff correctos. Prueba sintética rechazó 639 px y produjo 109444 bytes con 640 px. Pendiente validar carga completa en navegador.
- Despliegue d7dea65. Carga sintética de 900 × 700 en borrador temporal privado guardada como WebP de 814 bytes. Campo de creación verificado. Se ajusta img-src exclusivamente para las portadas firmadas de desarrollo tras detectar bloqueo al reabrir.
- Álbumes del fotógrafo y selector de carga muestran portadas cuadradas con enlaces firmados por página y un indicador para álbumes sin portada. TypeScript y git diff --check correctos.

## Checkout Pro Orders · desarrollo
- Nomada Race Dev creada. Webhook de prueba Order guardado. Se reemplazó Preferences por Orders en checkout y webhook. Validación en lib/checkout-order.ts. TypeScript, diff y diez casos sintéticos correctos. Falta configurar secretos en Vercel, validar firma, respuesta real de Orders y pago de prueba. Los reembolsos parciales no se contabilizan todavía.

## 16 diciembre · Prueba de Orders
- Las tres variables sensibles existen. Despliegue dpl_AsaR8kYPJ3TcEvhdP5XoQtbRPudP devolvió HTTP 200 y enlace de checkout chileno. Sin cobro. Primer simulador falló. Se cambia acuse HTTP 204 a 200 y se registra la etapa sin datos personales. TypeScript correcto.
- 704bf10 recibió el simulador con HTTP 401 por firma. Se verifica también el identificador original de Orders y se eliminan espacios exteriores del secreto. Se mantiene HMAC obligatorio.
