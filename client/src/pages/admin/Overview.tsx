import { useEffect, useState } from "react";
import { api } from "../../api";

type Overview = {
  students: { total: number; active: number; blocked: number };
  posts: { total: number; active: number; resolved: number; lost: number; found: number };
  misIds: { total: number; used: number };
};

function Card({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-[#dce7e7] bg-white p-5">
      <p className="text-3xl font-bold text-[#12395b]">{value}</p>
      <p className="mt-1 text-xs font-bold text-[#668093]">{label}</p>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-sm font-bold tracking-wide text-[#27475f]">{title}</h2>
      <div className="mt-3 grid grid-cols-2 gap-4 lg:grid-cols-4">{children}</div>
    </section>
  );
}

export default function Overview() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Overview>("/admin/overview", { token: sessionStorage.getItem("token") })
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load overview"));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-[-0.04em]">Overview</h1>
      <p className="mt-1 text-sm text-[#668093]">A quick look at CampusConnect.</p>

      {error && (
        <p className="mt-6 rounded-xl bg-[#fff0e8] px-4 py-3 text-xs font-bold text-[#da6439]">{error}</p>
      )}
      {!data && !error && <p className="mt-6 text-sm text-[#668093]">Loading...</p>}

      {data && (
        <>
          <Group title="STUDENTS">
            <Card label="Total students" value={data.students.total} />
            <Card label="Active" value={data.students.active} />
            <Card label="Blocked" value={data.students.blocked} />
          </Group>
          <Group title="POSTS">
            <Card label="Total posts" value={data.posts.total} />
            <Card label="Active" value={data.posts.active} />
            <Card label="Resolved" value={data.posts.resolved} />
            <Card label="Lost" value={data.posts.lost} />
            <Card label="Found" value={data.posts.found} />
          </Group>
          <Group title="MIS ID LIST">
            <Card label="Total MIS IDs" value={data.misIds.total} />
            <Card label="Registered" value={data.misIds.used} />
            <Card label="Not registered yet" value={data.misIds.total - data.misIds.used} />
          </Group>
        </>
      )}
    </div>
  );
}