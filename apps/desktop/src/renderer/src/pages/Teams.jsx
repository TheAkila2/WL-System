import { Plus, Users, Search, Edit2, Trash2 } from 'lucide-react';
import { useState, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input, Label, Select } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';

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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredTeams.map((team) => (
            <Card key={team.id} className="p-4 flex flex-col">
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-white truncate mb-1">{team.name}</h3>
              <p className="text-xs text-neutral-500 mb-3">{team.country}</p>
              <div className="flex gap-2 mt-auto pt-2 border-t border-neutral-100 dark:border-neutral-800">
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
