import { X, Info, Calendar, MapPin, UserRound, AlignLeft } from 'lucide-react';
import { useState, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import ImageUpload from '../components/ImageUpload';
import { PageHeader, Banner } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input, Label } from '../components/ui/Input';

const BLANK_FORM = {
  name: '',
  date: '',
  location: '',
  organizer: '',
  description: '',
  status: 'active',
  image_url: '',
  logo_url: '',
};

export default function Competitions() {
  const [competition, setCompetition] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState(BLANK_FORM);

  useEffect(() => {
    fetchCompetition();
  }, []);

  const toFormData = (data) => ({
    name: data.name || '',
    date: data.date ? new Date(data.date).toISOString().split('T')[0] : '',
    location: data.location || '',
    organizer: data.organizer || '',
    description: data.description || '',
    status: data.status || 'active',
    image_url: data.image_url || '',
    logo_url: data.logo_url || '',
  });

  const fetchCompetition = async () => {
    try {
      setLoading(true);
      const response = await api.get('/competitions/current');
      const data = response.data?.data;
      if (data) {
        setCompetition(data);
        setFormData(toFormData(data));
      } else {
        setEditing(true);
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Unknown error';
      toast.error(`Failed to load competition: ${errorMsg}`);
      setEditing(true);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.date || !formData.location) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      if (competition) {
        await api.put('/competitions/current', formData);
        toast.success('Competition updated successfully!');
      } else {
        try {
          await api.post('/competitions/initialize', formData);
          toast.success('Competition created successfully!');
        } catch (error) {
          const errorMsg = error.response?.data?.message || error.message;
          if (error.response?.status === 409 || errorMsg?.includes('already exists')) {
            toast.error('A competition already exists. Loading it now...');
            setTimeout(() => fetchCompetition(), 1500);
            return;
          }
          throw error;
        }
      }
      setEditing(false);
      await fetchCompetition();
    } catch (error) {
      const errorMsg = error.response?.data?.error?.message || error.response?.data?.message || error.message;
      toast.error(competition ? `Failed to update: ${errorMsg}` : `Failed to create: ${errorMsg}`);
    }
  };

  const handleCancel = () => {
    if (competition) {
      setFormData(toFormData(competition));
      setEditing(false);
    }
  };

  const handleDelete = async () => {
    if (!competition) return;
    if (
      !window.confirm(
        'Are you sure you want to delete this competition? This will also delete all associated sessions, athletes, and attempts. This action cannot be undone.'
      )
    )
      return;

    try {
      await api.delete(`/competitions/${competition.id}`);
      toast.success('Competition deleted successfully');
      setCompetition(null);
      setEditing(true);
      setFormData(BLANK_FORM);
    } catch (error) {
      toast.error(`Failed to delete competition: ${error.response?.data?.message || error.message}`);
    }
  };

  const statusBadge = (status) =>
    status === 'active' ? 'success' : status === 'upcoming' ? 'accent' : 'default';

  return (
    <div>
      <PageHeader
        title="Competition"
        subtitle="Manage your competition's information"
        actions={
          !editing && competition ? (
            <>
              <Button variant="secondary" onClick={() => setEditing(true)}>
                Edit
              </Button>
              <Button variant="danger" onClick={handleDelete}>
                Delete
              </Button>
            </>
          ) : null
        }
      />

      {loading ? (
        <Card className="p-12 text-center text-neutral-500">Loading competition…</Card>
      ) : editing ? (
        <>
          {!competition && (
            <Banner variant="info" icon={Info}>
              You can only have one active competition at a time.
            </Banner>
          )}
          <Card className="p-8">
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-white mb-6">
              {competition ? 'Edit Competition' : 'Create Competition'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div>
                  <Label>Competition Name *</Label>
                  <Input
                    placeholder="Competition Name"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Date *</Label>
                  <Input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Location *</Label>
                  <Input
                    placeholder="Location"
                    required
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Organizer</Label>
                  <Input
                    placeholder="Organizer"
                    value={formData.organizer}
                    onChange={(e) => setFormData({ ...formData, organizer: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <Label>Description</Label>
                <textarea
                  placeholder="Description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="input"
                  rows={3}
                />
              </div>

              <div>
                <Label>Competition Image</Label>
                <div className="space-y-2">
                  {formData.image_url && (
                    <div className="relative inline-block">
                      <img
                        src={formData.image_url}
                        alt="Competition"
                        className="h-28 w-auto rounded-lg border border-neutral-200 dark:border-neutral-700 object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, image_url: '' })}
                        className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )}
                  <ImageUpload
                    currentImageUrl={formData.image_url}
                    uploadEndpoint="/uploads/competitions/upload-image"
                    onUploadSuccess={(data) => setFormData({ ...formData, image_url: data.url })}
                    label="Upload Competition Image"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <Button type="submit" className="flex-1">
                  {competition ? 'Save Changes' : 'Create Competition'}
                </Button>
                {competition && (
                  <Button type="button" variant="secondary" className="flex-1" onClick={handleCancel}>
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </Card>
        </>
      ) : (
        <Card className="overflow-hidden">
          <div className="flex flex-col sm:flex-row">
            {competition.image_url && (
              <div className="w-full h-40 sm:h-auto sm:w-48 shrink-0 overflow-hidden">
                <img src={competition.image_url} alt="" className="w-full h-full object-cover" />
              </div>
            )}
          <div className="p-8 flex-1 min-w-0">
            <div className="mb-6">
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-semibold text-neutral-900 dark:text-white">{competition.name}</h2>
                <Badge variant={statusBadge(competition.status)}>{competition.status.toUpperCase()}</Badge>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-accent/10 text-accent flex items-center justify-center shrink-0">
                  <Calendar size={16} />
                </div>
                <div>
                  <p className="text-xs text-neutral-500">Date</p>
                  <p className="text-sm font-medium text-neutral-900 dark:text-white">
                    {new Date(competition.date).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-accent/10 text-accent flex items-center justify-center shrink-0">
                  <MapPin size={16} />
                </div>
                <div>
                  <p className="text-xs text-neutral-500">Location</p>
                  <p className="text-sm font-medium text-neutral-900 dark:text-white">{competition.location}</p>
                </div>
              </div>
              {competition.organizer && (
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-accent/10 text-accent flex items-center justify-center shrink-0">
                    <UserRound size={16} />
                  </div>
                  <div>
                    <p className="text-xs text-neutral-500">Organizer</p>
                    <p className="text-sm font-medium text-neutral-900 dark:text-white">{competition.organizer}</p>
                  </div>
                </div>
              )}
            </div>

            {competition.description && (
              <div className="flex items-start gap-3 mt-6 pt-6 border-t border-neutral-100 dark:border-neutral-800">
                <div className="w-9 h-9 rounded-lg bg-neutral-100 dark:bg-white/5 text-neutral-500 flex items-center justify-center shrink-0">
                  <AlignLeft size={16} />
                </div>
                <div>
                  <p className="text-xs text-neutral-500 mb-1">Description</p>
                  <p className="text-sm text-neutral-600 dark:text-neutral-400">{competition.description}</p>
                </div>
              </div>
            )}
          </div>
          </div>
        </Card>
      )}
    </div>
  );
}
