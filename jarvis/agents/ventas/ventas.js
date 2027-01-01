import { appendAgentLog, readMemory } from "../../runtime.js";

export function summarizeSales(sales, weeklyGoal) {
  const validSales = Array.isArray(sales) ? sales.filter((sale) => Number.isFinite(sale?.amount) && sale.amount >= 0) : [];
  const total = validSales.reduce((sum, sale) => sum + sale.amount, 0);
  const goal = Number.isFinite(weeklyGoal) && weeklyGoal > 0 ? weeklyGoal : null;
  return { total, goal, remaining: goal === null ? null : Math.max(0, goal - total), count: validSales.length };
}

export function createQuote(items) {
  if (!Array.isArray(items) || !items.length) throw new Error("El presupuesto necesita al menos un artículo.");
  const lines = items.map((item) => {
    const quantity = Number(item?.quantity);
    const unitPrice = Number(item?.unitPrice);
    if (!String(item?.name ?? "").trim() || !Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(unitPrice) || unitPrice < 0) {
      throw new Error("Cada artículo necesita nombre, cantidad positiva y precio no negativo.");
    }
    return { name: String(item.name).trim(), quantity, unitPrice, total: Math.round(quantity * unitPrice * 100) / 100 };
  });
  return { lines, total: Math.round(lines.reduce((sum, line) => sum + line.total, 0) * 100) / 100, status: "draft" };
}

export async function run(input, options = {}) {
  await readMemory(import.meta.url);
  if (options.quote) {
    const quote = createQuote(options.quote);
    await appendAgentLog(import.meta.url, "Se preparó un presupuesto en borrador sin enviarlo.");
    return { reply: `Presupuesto borrador: total ${quote.total}. No se envió al cliente.`, quote };
  }
  const summary = summarizeSales(options.sales, options.weeklyGoal);
  await appendAgentLog(import.meta.url, "Se preparó un resumen de ventas con los datos proporcionados; no se contactó a clientes.");
  if (/\b(farmacia|farmacias)\b/i.test(String(input))) {
    return { reply: "No tengo una búsqueda web verificada en esta versión; no inventaré farmacias ni datos de tiendas.", status: "no_live_search", summary };
  }
  if (!summary.count) return { reply: "Aún no tengo ventas confirmadas para esta semana; indíqueme los datos para calcular el avance.", status: "no_sales", summary };
  const target = summary.goal === null ? "no se configuró una meta semanal" : `faltan ${summary.remaining} para la meta`;
  return { reply: `Lleva ${summary.total} en ${summary.count} ventas; ${target}.`, status: "summary", summary };
}
