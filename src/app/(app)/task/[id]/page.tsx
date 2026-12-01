import { notFound } from "next/navigation";
import { PageHeader, PageShell } from "@/components/page-header";
import { requireLearner } from "@/lib/server/auth";

export default async function TaskPage({ params }: PageProps<"/task/[id]">) {
  const { id } = await params;
  const { supabase, userId } = await requireLearner();
  const { data: task } = await supabase.from("tasks").select("*").eq("id", id).eq("user_id", userId).maybeSingle();
  if (!task) notFound();
  return (
    <PageShell>
      <PageHeader title={task.title} subtitle="This task screen arrives in the next phase." />
    </PageShell>
  );
}
