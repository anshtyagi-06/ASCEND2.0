import RoadmapExplorer from "@/components/roadmap-explorer";
import { PageHeader, Panel, SectionTitle, StatCard, Badge } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getRoadmapItems, getRoadmapMonths } from "@/lib/queries";
import { deptName, hoursLabel } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function RoadmapPage() {
  const user = await requireUser();
  const [months, items] = await Promise.all([getRoadmapMonths(user.id), getRoadmapItems(user.id)]);

  const total = items.length;
  const done = items.filter((item) => item.status === "done").length;
  const plannedMinutes = items.reduce((sum, item) => sum + item.plannedMinutes, 0);
  const departments = [...new Set(items.map((item) => item.department))];

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="2027 Master Roadmap"
        title="Year → Month → Week → Day → Department → Subject → Topic → Task"
        description="A complete, editable year-long development system for 2027. Six departments, twelve monthly environments, calendar-accurate weeks and a daily timetable. Nothing is marked complete unless you complete it."
      >
        <div className="flex flex-wrap gap-2">
          {departments.map((dept) => (
            <Badge key={dept} tone="cyan">
              {deptName(dept)}
            </Badge>
          ))}
        </div>
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Roadmap items" value={total} sub={`${months.length} monthly environments`} accent="#4285FF" />
        <StatCard label="Completed" value={done} sub={`${total ? Math.round((done / total) * 100) : 0}% of the year`} accent="#26D9FF" />
        <StatCard label="Planned effort" value={hoursLabel(plannedMinutes)} sub="Sum of planned task durations" accent="#8657FF" />
        <StatCard label="Weekly reviews" value={months.filter((m) => m.reflection).length} sub="Months with a written reflection" accent="#C05BFF" />
      </div>

      <Panel>
        <SectionTitle
          title="Interactive roadmap"
          subtitle="Switch between the 12-month year view, month & week view with weekly goals, the day timetable, and the flat list. Every item supports add / edit / delete / duplicate / move and completion tracking."
        />
        <RoadmapExplorer
          months={months.map((month) => ({
            id: month.id,
            year: month.year,
            month: month.month,
            headline: month.headline,
            objectives: month.objectives,
            learningTargets: month.learningTargets,
            academicTargets: month.academicTargets,
            projectTargets: month.projectTargets,
            milestone: month.milestone,
            reflection: month.reflection,
          }))}
          items={items.map((item) => ({
            id: item.id,
            year: item.year,
            month: item.month,
            week: item.week,
            date: item.date,
            department: item.department,
            subject: item.subject,
            title: item.title,
            topic: item.topic,
            startTime: item.startTime,
            endTime: item.endTime,
            plannedMinutes: item.plannedMinutes,
            priority: item.priority,
            status: item.status,
            notes: item.notes,
            resourceUrl: item.resourceUrl,
          }))}
        />
      </Panel>
    </div>
  );
}
