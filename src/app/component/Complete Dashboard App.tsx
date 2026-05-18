"use client";

import React, { useMemo, useState } from 'react';

type Role = 'admin' | 'editor' | 'viewer';

type User = {
  name: string;
  email: string;
  role: Role;
};

type Project = {
  id: number;
  name: string;
  status: 'active' | 'paused' | 'done';
  owner: string;
};

type Stat = {
  label: string;
  value: string;
};

const USERS: User[] = [
  { name: 'Amina Carter', email: 'amina@example.com', role: 'admin' },
  { name: 'Jordan Lee', email: 'jordan@example.com', role: 'editor' },
  { name: 'Sam Patel', email: 'sam@example.com', role: 'viewer' },
];

const PROJECTS: Project[] = [
  { id: 1, name: 'Atlas', status: 'active', owner: 'Amina Carter' },
  { id: 2, name: 'Pulse', status: 'paused', owner: 'Jordan Lee' },
  { id: 3, name: 'Nova', status: 'done', owner: 'Sam Patel' },
];

const STATS: Stat[] = [
  { label: 'Revenue', value: '$48.2k' },
  { label: 'Active Users', value: '1,284' },
  { label: 'Open Tasks', value: '37' },
];

function statusClasses(status: Project['status']) {
  switch (status) {
    case 'active':
      return 'bg-emerald-100 text-emerald-700';
    case 'paused':
      return 'bg-amber-100 text-amber-700';
    case 'done':
      return 'bg-slate-100 text-slate-700';
  }
}

const DashboardApp: React.FC = () => {
  const [selectedRole, setSelectedRole] = useState<Role | 'all'>('all');
  const [selectedProjectId, setSelectedProjectId] = useState<number>(1);

  const filteredUsers = useMemo(() => {
    if (selectedRole === 'all') return USERS;
    return USERS.filter(user => user.role === selectedRole);
  }, [selectedRole]);

  const selectedProject = PROJECTS.find(project => project.id === selectedProjectId) ?? PROJECTS[0];

  return (
    <main className="min-h-0 bg-gradient-to-br from-slate-100 via-indigo-50 to-white px-4 py-6 sm:py-8">
      <div className="mx-auto max-w-6xl space-y-5 sm:space-y-6">
        <section className="rounded-3xl bg-slate-900 p-5 sm:p-8 text-white shadow-2xl shadow-slate-900/10">
          <p className="text-sm uppercase tracking-[0.3em] text-indigo-200">Complete Dashboard</p>
          <h1 className="mt-3 text-4xl font-bold">Operations overview</h1>
          <p className="mt-3 max-w-2xl text-sm text-slate-300">
            A self-contained dashboard demo showing stats, projects, and team filtering without external router dependencies.
          </p>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          {STATS.map(stat => (
            <div key={stat.label} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
              <p className="text-sm text-slate-500">{stat.label}</p>
              <p className="mt-2 text-3xl font-semibold text-slate-900">{stat.value}</p>
            </div>
          ))}
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">Team members</h2>
                <p className="text-sm text-slate-500">Filter the list by role.</p>
              </div>
              <div className="flex gap-2">
                {(['all', 'admin', 'editor', 'viewer'] as const).map(role => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setSelectedRole(role)}
                    className={`rounded-full px-3 py-1 text-sm font-medium transition ${
                      selectedRole === role
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 space-y-3">
              {filteredUsers.map(user => (
                <div key={user.email} className="flex items-center justify-between rounded-2xl border border-slate-200 p-4">
                  <div>
                    <p className="font-medium text-slate-900">{user.name}</p>
                    <p className="text-sm text-slate-500">{user.email}</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-600">
                    {user.role}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
              <h2 className="text-xl font-semibold text-slate-900">Projects</h2>
              <div className="mt-4 space-y-3">
                {PROJECTS.map(project => (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => setSelectedProjectId(project.id)}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      selectedProjectId === project.id
                        ? 'border-indigo-500 bg-indigo-50'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-semibold text-slate-900">{project.name}</p>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClasses(project.status)}`}>
                        {project.status}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-slate-500">Owner: {project.owner}</p>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-3xl bg-slate-900 p-6 text-white shadow-sm">
              <h2 className="text-xl font-semibold">Selected project</h2>
              <div className="mt-4 rounded-2xl bg-white/10 p-4 backdrop-blur">
                <p className="text-lg font-semibold">{selectedProject.name}</p>
                <p className="mt-1 text-sm text-slate-300">Owner: {selectedProject.owner}</p>
                <p className="mt-1 text-sm text-slate-300">Status: {selectedProject.status}</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
};

export default DashboardApp;
