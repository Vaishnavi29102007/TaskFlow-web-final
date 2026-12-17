import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Edit3,
  Mail,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SectionLoader } from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { RoleBadge } from '../components/StatusBadge';
import MemberModal from '../components/MemberModal';
import ConfirmModal from '../components/ConfirmModal';
import { formatDate, getInitials } from '../utils/formatters';

export default function TeamPage() {
  const { user: currentUser, isAdmin } = useAuth();
  const toast = useToast();

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchMembers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/users');
      setMembers(data.users || []);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Failed to load team members.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const handleSaveMember = async (payload) => {
    setSaving(true);
    try {
      if (editingMember) {
        const { data } = await api.put(`/users/${editingMember._id}`, payload);
        setMembers((prev) => prev.map((m) => (m._id === data.user._id ? data.user : m)));
        toast.success('Team member updated.');
      } else {
        const { data } = await api.post('/users', payload);
        setMembers((prev) => [...prev, data.user]);
        toast.success(`${data.user.name} added to the team.`);
      }
      setModalOpen(false);
      setEditingMember(null);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Unable to save team member.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMember = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await api.delete(`/users/${deleteTarget._id}`);
      setMembers((prev) => prev.filter((m) => m._id !== deleteTarget._id));
      toast.success('Team member removed.');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.friendlyMessage || 'Unable to remove team member.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <SectionLoader message="Loading team directory..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Team Directory</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {members.length} active {members.length === 1 ? 'member' : 'members'} in this workspace
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setEditingMember(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 hover:from-violet-500 hover:to-cyan-400 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 transition-all"
          >
            <UserPlus className="h-4 w-4" />
            Add Member
          </button>
        )}
      </div>

      {members.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No team members yet"
          description="Add team members to collaborate and assign tasks."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {members.map((member) => {
            const assigned = member.assignedCount || 0;
            const completed = member.completedCount || 0;
            const rate = assigned > 0 ? Math.round((completed / assigned) * 100) : 0;
            const isSelf = member._id === currentUser?._id;

            return (
              <div
                key={member._id}
                className="glass-card rounded-2xl p-6 flex flex-col justify-between gap-5 hover:border-violet-400/35 transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-400 flex items-center justify-center text-sm font-bold text-white shrink-0 shadow-lg shadow-violet-600/20">
                      {getInitials(member.name)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-white truncate">{member.name}</h3>
                        {isSelf && (
                          <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-white/10 text-slate-300">
                            You
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5 truncate">
                        <Mail className="h-3.5 w-3.5 shrink-0" />
                        {member.email}
                      </p>
                    </div>
                  </div>
                  <RoleBadge role={member.role} />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3">
                    <p className="text-xs text-slate-400 flex items-center gap-1.5">
                      <ClipboardList className="h-3.5 w-3.5 text-violet-300" />
                      Assigned
                    </p>
                    <p className="text-xl font-bold text-white mt-1">{assigned}</p>
                  </div>
                  <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3">
                    <p className="text-xs text-slate-400 flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                      Completed
                    </p>
                    <p className="text-xl font-bold text-emerald-300 mt-1">{completed}</p>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-400">Completion progress</span>
                    <span className="font-semibold text-cyan-300">{rate}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-500"
                      style={{ width: `${rate}%` }}
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
                  <span>Joined {formatDate(member.createdAt)}</span>
                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMember(member);
                          setModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg text-slate-300 hover:text-violet-300 hover:bg-white/5 transition-colors"
                        title="Edit member"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(member)}
                          className="p-1.5 rounded-lg text-slate-300 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                          title="Remove member"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <MemberModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingMember(null);
        }}
        onSubmit={handleSaveMember}
        initialMember={editingMember}
        loading={saving}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteMember}
        title="Remove Team Member"
        message={`Remove ${deleteTarget?.name} from TaskFlow? Any tasks currently assigned to them will become unassigned.`}
        confirmLabel="Remove Member"
        loading={saving}
      />
    </div>
  );
}
