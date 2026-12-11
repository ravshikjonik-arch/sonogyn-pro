"use client";

/** Подсказка только для локального запуска. В боевой скрипт не входит. */
export function SupabaseEnvMissingDev() {
  return (
    <div className="min-h-screen bg-slate-100 px-6 py-16 text-slate-900">
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-300 bg-white p-8 shadow-lg">
        <h1 className="text-xl font-bold text-slate-950">Локально не подключён вход</h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-700">
          В локальном файле окружения нет адреса базы и публичного ключа. После правки полностью перезапустите
          локальный сервер.
        </p>
      </div>
    </div>
  );
}
