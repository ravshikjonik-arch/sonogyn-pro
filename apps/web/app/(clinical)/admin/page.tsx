import Link from "next/link";
import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { createClient } from "@/utils/supabase/server";

/**
 * Administrator moderation cockpit — gated entirely server-side via Supabase profile role.
 */
export default async function AdminDashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?redirectedFrom=/admin");
  }

  const { data: profile } = await supabase.from("profiles").select("role, full_name").eq("id", user.id).maybeSingle();

  if (!profile || profile.role !== "admin") {
    redirect("/app");
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-6 py-12">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-[var(--clinical-foreground-muted)]">
          Администратор
        </p>
        <h1 className="text-3xl font-black tracking-tight text-[var(--clinical-foreground)]">Служебная панель</h1>
        <p className="text-sm text-[var(--clinical-foreground-muted)]">
          Вы вошли как <span className="font-semibold">{profile.full_name ?? user.email}</span>
        </p>
      </header>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          { title: "Медицинский допуск", body: "Проверка врачей, ординаторов и студентов для закрытой платформы." },
          { title: "Очередь модерации", body: "Проверка учебных случаев до публикации." },
          { title: "Выгрузка статистики", body: "События сайта и таблица analytics_events." },
        ].map((card) => (
          <div key={card.title} className="rounded-2xl border border-[var(--clinical-border)] bg-white p-5 shadow-sm">
            <p className="text-sm font-bold text-[var(--clinical-foreground)]">{card.title}</p>
            <p className="mt-2 text-xs leading-relaxed text-[var(--clinical-foreground-muted)]">{card.body}</p>
          </div>
        ))}
      </section>

      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/admin/medical-access">Медицинский допуск</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/admin/verifications">Заявки на ✓ врача</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/admin/reputation">Репутация · штрафы</Link>
        </Button>
        <Button asChild>
          <Link href="/admin/nosologies">Нозологии (редактор)</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/admin/regulations">Приказы и клинические рекомендации</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/admin/source-studio">Мастерская источников</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/author">Панель автора курсов</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/app">Вернуться в кабинет</Link>
        </Button>
      </div>
    </div>
  );
}
