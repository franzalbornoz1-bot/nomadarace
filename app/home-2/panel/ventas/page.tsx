import { requirePortalMember } from "@/lib/portal-access";

const chile = "America/Santiago";
const monthKey = new Intl.DateTimeFormat("sv-SE", { year: "numeric", month: "2-digit", timeZone: chile });
const displayMonth = new Intl.DateTimeFormat("es-CL", { month: "long", year: "numeric", timeZone: chile });
const currency = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" });

export default async function PhotoSalesPage({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const { client } = await requirePortalMember();
  const { mes } = await searchParams;
  const current = monthKey.format(new Date());
  const month = typeof mes === "string" && /^20\d{2}-(0[1-9]|1[0-2])$/.test(mes) && mes <= current ? mes : current;
  const monthLabel = displayMonth.format(new Date(`${month}-02T12:00:00Z`));
  const testOrders = process.env.NOMADA_APP_ENV === "development";
  const { data, error } = await client.rpc("photo_sales_month", {
    requested_month: `${month}-01`,
    test_orders: testOrders,
  }).single<{ order_count: number; photo_count: number; total_clp: number }>();

  return <section className="mx-auto max-w-5xl">
    <h1 className="text-3xl font-bold tracking-tight">Ventas</h1>
    <p className="mt-3 text-sm text-zinc-600">{testOrders ? "Ventas de prueba confirmadas por mes." : "Ventas confirmadas por mes."}</p>
    <form className="mt-6 flex flex-wrap items-end gap-3">
      <label className="grid gap-2 text-sm font-semibold">Mes
        <input type="month" name="mes" required defaultValue={month} max={current} className="min-h-11 rounded-xl border border-zinc-300 bg-white px-3" />
      </label>
      <button className="min-h-11 rounded-xl bg-orange-700 px-4 font-semibold text-white hover:bg-orange-800">Ver mes</button>
    </form>
    <h2 className="mt-8 text-lg font-bold capitalize">{monthLabel}</h2>
    {error || !data ? <p role="alert" className="mt-4 rounded-xl border bg-white p-5">No pudimos consultar las ventas. Inténtalo de nuevo.</p> :
      <>
        <dl className="mt-4 grid gap-4 sm:grid-cols-3">
          {[
            ["Fotos vendidas", data.photo_count],
            ["Pedidos pagados", data.order_count],
            ["Ingresos brutos", currency.format(data.total_clp)],
          ].map(([label, value]) => <div key={label} className="rounded-2xl border bg-white p-5">
            <dt className="text-sm font-semibold text-zinc-600">{label}</dt>
            <dd className="mt-2 text-3xl font-bold tabular-nums">{value}</dd>
          </div>)}
        </dl>
        {data.order_count === 0 && <p className="mt-5 text-sm text-zinc-600">Aún no hay pedidos pagados en este mes.</p>}
      </>}
  </section>;
}
