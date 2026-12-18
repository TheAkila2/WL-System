import { Plus, Users, Search, Edit2, Trash2, Phone } from 'lucide-react';
import { useState, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState } from '../components/ui/PageHeader';
import { Card, StatCard } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input, Label, Select } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';

const TEAM_COLORS = [
  'bg-accent/10 text-accent',
  'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
  'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
];

function teamColor(id) {
  let hash = 0;
  for (const ch of String(id)) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return TEAM_COLORS[hash % TEAM_COLORS.length];
}

const BLANK_FORM = { name: '', country: '', manager_name: '', manager_phone: '', age_category: '' };

export default function Teams() {
  const [teams, setTeams] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState(BLANK_FORM);

  useEffect(() => {
    fetchTeams();
  }, []);

  const fetchTeams = async () => {
    try {
      const response = await api.get('/teams');
      setTeams(response.data.data);
    } catch (error) {
      toast.error('Failed to fetch teams');
    }
  };

  const filteredTeams = teams.filter(
    (team) =>
      team.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      team.country.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (editingId) {
        await api.put(`/teams/${editingId}`, formData);
        toast.success('Team updated successfully');
      } else {
        await api.post('/teams', formData);
        toast.success('Team created successfully');
      }
      setShowForm(false);
      setEditingId(null);
      setFormData(BLANK_FORM);
      fetchTeams();
    } catch (error) {
      toast.error(error.response?.data?.error?.message || 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (team) => {
    setEditingId(team.id);
    setFormData({
      name: team.name,
      country: team.country,
      manager_name: team.manager_name || '',
      manager_phone: team.manager_phone || '',
      age_category: team.age_category || '',
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this team?')) return;
    try {
      await api.delete(`/teams/${id}`);
      toast.success('Team deleted successfully');
      fetchTeams();
    } catch (error) {
      toast.error(error.response?.data?.error?.message || 'Failed to delete team');
    }
  };

  return (
    <div>
      <PageHeader
        title="Teams"
        subtitle="Manage teams and clubs"
        actions={
          <Button
            onClick={() => {
              setEditingId(null);
              setFormData(BLANK_FORM);
              setShowForm(true);
            }}
          >
            <Plus size={16} /> New Team
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard icon={Users} label="Total Teams" value={teams.length} />
        <StatCard
          icon={Users}
          label="Total Athletes"
          value={teams.reduce((sum, t) => sum + (t.athlete_count || 0), 0)}
          accentClassName="bg-blue-50 dark:bg-blue-900/20 text-blue-600"
        />
        <StatCard
          icon={Phone}
          label="With Manager Assigned"
          value={teams.filter((t) => t.manager_name).length}
          accentClassName="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
        />
      </div>

      <div className="relative mb-4 max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" size={16} />
        <Input
          placeholder="Search teams…"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-9"
        />
      </div>

      {filteredTeams.length === 0 ? (
        <Card>
          <EmptyState
            icon={Users}
            title="No teams found"
            description={searchTerm ? 'Try adjusting your search' : 'Get started by creating a team'}
            action={!searchTerm && <Button onClick={() => setShowForm(true)}><Plus size={16} /> Create First Team</Button>}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTeams.map((team) => (
            <Card key={team.id} className="p-5 flex flex-col">
              <div className="flex items-start gap-3 mb-4">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 font-bold text-sm ${teamColor(team.id)}`}
                >
                  {team.country?.slice(0, 3) || team.name?.slice(0, 2)}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-neutral-900 dark:text-white truncate">{team.name}</h3>
                  <p className="text-xs text-neutral-500">{team.country}</p>
                </div>
                {team.age_category && <Badge>{team.age_category}</Badge>}
              </div>

              <div className="space-y-1.5 mb-4 text-xs text-neutral-600 dark:text-neutral-400">
                <div className="flex items-center gap-1.5">
                  <Users size={13} className="text-neutral-400 shrink-0" />
                  <span>
                    {team.athlete_count || 0} athlete{team.athlete_count === 1 ? '' : 's'}
                  </span>
                </div>
                {team.manager_name && (
                  <div className="flex items-center gap-1.5 truncate">
                    <Phone size={13} className="text-neutral-400 shrink-0" />
                    <span className="truncate">
                      {team.manager_name}
                      {team.manager_phone ? ` · ${team.manager_phone}` : ''}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex gap-2 mt-auto pt-3 border-t border-neutral-100 dark:border-neutral-800">
                <button
                  onClick={() => handleEdit(team)}
                  className="flex-1 py-1.5 bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-white hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-full text-xs font-semibold flex items-center justify-center gap-1"
                >
                  <Edit2 size={12} /> Edit
                </button>
                <button
                  onClick={() => handleDelete(team.id)}
                  className="flex-1 py-1.5 bg-red-50 dark:bg-neutral-800 text-red-700 dark:text-red-400 hover:bg-red-100 dark:hover:bg-neutral-700 rounded-full text-xs font-semibold flex items-center justify-center gap-1"
                >
                  <Trash2 size={12} /> Delete
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={showForm} onClose={() => setShowForm(false)} title={editingId ? 'Edit Team' : 'Create New Team'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Team Name</Label>
              <Input
                placeholder="Team Name"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div>
              <Label>Team Code</Label>
              <Input
                placeholder="e.g., USA, TEAM01"
                required
                value={formData.country}
                onChange={(e) => setFormData({ ...formData, country: e.target.value.toUpperCase() })}
              />
            </div>
            <div>
              <Label>Manager Name</Label>
              <Input
                placeholder="Manager/Coach/Captain Name"
                value={formData.manager_name}
                onChange={(e) => setFormData({ ...formData, manager_name: e.target.value })}
              />
            </div>
            <div>
              <Label>Manager Phone</Label>
              <Input
                type="tel"
                placeholder="Manager Phone Number"
                value={formData.manager_phone}
                onChange={(e) => setFormData({ ...formData, manager_phone: e.target.value })}
              />
            </div>
            <div>
              <Label>Age Category</Label>
              <Select value={formData.age_category} onChange={(e) => setFormData({ ...formData, age_category: e.target.value })}>
                <option value="">Select category</option>
                <option value="Youth">Youth</option>
                <option value="Junior">Junior</option>
                <option value="Senior">Senior</option>
              </Select>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? 'Saving…' : editingId ? 'Save Changes' : 'Create Team'}
            </Button>
            <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
