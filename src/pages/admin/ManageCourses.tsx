import { useState, useEffect, FormEvent, useRef } from 'react';
import { collection, query, orderBy, onSnapshot, doc, setDoc, deleteDoc, Timestamp } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../../lib/firebase';
import { handleFirestoreError, OperationType } from '../../lib/firebaseError';
import { Plus, Trash2, Edit2, Code2, Smartphone, MonitorPlay, Palette, Database, Sparkles, Video, Loader2 } from 'lucide-react';

const AVAILABLE_ICONS = ['Code2', 'Smartphone', 'MonitorPlay', 'Palette', 'Database', 'Sparkles', 'Video'];

export default function ManageCourses() {
  const [courses, setCourses] = useState<any[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({ id: '', title: '', description: '', icon: 'Code2', color: 'text-blue-400', bg: 'bg-blue-400/10', videoUrl: '', price: '', actionUrl: '', coverPhoto: '', accessKey: '' });

  useEffect(() => {
    const q = query(collection(db, 'courses'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setCourses(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'courses'));
    return () => unsubscribe();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'video' | 'image') => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (type === 'video' && !file.type.startsWith('video/')) {
      alert('Veuillez sélectionner un fichier vidéo.');
      return;
    }
    if (type === 'image' && !file.type.startsWith('image/')) {
      alert('Veuillez sélectionner une image.');
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    const folder = type === 'video' ? 'course_videos' : 'course_covers';
    const storageRef = ref(storage, `${folder}/${Date.now()}_${file.name}`);
    const uploadTask = uploadBytesResumable(storageRef, file);

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        setUploadProgress(progress);
      },
      (error) => {
        console.error('Upload failed:', error);
        alert('Erreur lors de l\'upload.');
        setIsUploading(false);
      },
      async () => {
        const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
        if (type === 'video') {
          setFormData(prev => ({ ...prev, videoUrl: downloadURL }));
        } else {
          setFormData(prev => ({ ...prev, coverPhoto: downloadURL }));
        }
        setIsUploading(false);
      }
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isUploading) {
      alert("Veuillez patienter la fin de l'upload.");
      return;
    }

    try {
      const isNew = !formData.id;
      const courseId = isNew ? doc(collection(db, 'courses')).id : formData.id;
      const courseRef = doc(db, 'courses', courseId);
      
      const payload: any = {
        title: formData.title,
        description: formData.description,
        icon: formData.icon,
        color: formData.color,
        bg: formData.bg,
        videoUrl: formData.videoUrl || '',
        price: formData.price || '',
        actionUrl: formData.actionUrl || '',
        coverPhoto: formData.coverPhoto || '',
        accessKey: formData.accessKey || '',
        updatedAt: Timestamp.now(),
      };
      
      if (isNew) {
        payload.createdAt = Timestamp.now();
      } else {
        const existing = courses.find(c => c.id === courseId);
        payload.createdAt = existing?.createdAt || Timestamp.now();
      }

      await setDoc(courseRef, payload);
      setIsAdding(false);
      setFormData({ id: '', title: '', description: '', icon: 'Code2', color: 'text-blue-400', bg: 'bg-blue-400/10', videoUrl: '', price: '', actionUrl: '', coverPhoto: '', accessKey: '' });
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'courses');
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Supprimer cette formation ?')) {
      try {
        await deleteDoc(doc(db, 'courses', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `courses/${id}`);
      }
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold text-white">Gérer les Formations</h1>
        <button 
          onClick={() => { setIsAdding(true); setFormData({ id: '', title: '', description: '', icon: 'Code2', color: 'text-blue-400', bg: 'bg-blue-400/10', videoUrl: '', price: '' }); }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
        >
          <Plus className="w-5 h-5" /> Ajouter
        </button>
      </div>

      {isAdding && (
        <form onSubmit={handleSubmit} className="bg-slate-900 border border-white/10 p-6 rounded-xl mb-8">
          <h2 className="text-xl font-bold text-white mb-4">{formData.id ? 'Modifier' : 'Ajouter'} une formation</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-slate-400 text-sm mb-1">Titre</label>
              <input required type="text" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full bg-slate-950 border border-white/10 rounded-lg p-3 text-white" />
            </div>
            <div>
              <label className="block text-slate-400 text-sm mb-1">Description</label>
              <textarea required value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full bg-slate-950 border border-white/10 rounded-lg p-3 text-white h-24" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 text-sm mb-1">Prix (ex: 2 500 HTG/mois)</label>
                <input type="text" value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} className="w-full bg-slate-950 border border-white/10 rounded-lg p-3 text-white" />
              </div>
              <div>
                <label className="block text-slate-400 text-sm mb-1">Bouton Action (URL)</label>
                <input type="text" value={formData.actionUrl} onChange={e => setFormData({...formData, actionUrl: e.target.value})} className="w-full bg-slate-950 border border-white/10 rounded-lg p-3 text-white" placeholder="Lien WhatsApp ou Paiement..." />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 text-sm mb-1">Vidéo de la formation</label>
                <div className="flex items-center gap-3">
                  <input 
                    type="file" 
                    accept="video/*" 
                    onChange={(e) => handleFileUpload(e, 'video')}
                    className="hidden" 
                    id="video-upload"
                  />
                  <label 
                    htmlFor="video-upload" 
                    className="cursor-pointer bg-slate-800 hover:bg-slate-700 text-white px-4 py-3 rounded-lg border border-white/10 flex-1 text-center transition"
                  >
                    {isUploading ? `Upload en cours...` : 'Choisir une vidéo...'}
                  </label>
                  {formData.videoUrl && !isUploading && (
                    <div className="flex items-center text-green-400 gap-1 text-sm bg-green-500/10 px-3 py-1 rounded-lg shrink-0">
                      <Video className="w-4 h-4" /> Prête
                      <button type="button" onClick={() => setFormData({...formData, videoUrl: ''})} className="ml-2 text-red-400 hover:text-red-300">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div>
                <label className="block text-slate-400 text-sm mb-1">Photo de couverture</label>
                <div className="flex items-center gap-3">
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={(e) => handleFileUpload(e, 'image')}
                    className="hidden" 
                    id="image-upload"
                  />
                  <label 
                    htmlFor="image-upload" 
                    className="cursor-pointer bg-slate-800 hover:bg-slate-700 text-white px-4 py-3 rounded-lg border border-white/10 flex-1 text-center transition"
                  >
                    {isUploading ? `Upload en cours...` : 'Choisir une image...'}
                  </label>
                  {formData.coverPhoto && !isUploading && (
                    <div className="flex items-center text-green-400 gap-1 text-sm bg-green-500/10 px-3 py-1 rounded-lg shrink-0">
                      <Video className="w-4 h-4" /> Prête
                      <button type="button" onClick={() => setFormData({...formData, coverPhoto: ''})} className="ml-2 text-red-400 hover:text-red-300">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-slate-400 text-sm mb-1">Icône</label>
                <select value={formData.icon} onChange={e => setFormData({...formData, icon: e.target.value})} className="w-full bg-slate-950 border border-white/10 rounded-lg p-3 text-white">
                  {AVAILABLE_ICONS.map(i => <option key={i} value={i}>{i}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-slate-400 text-sm mb-1">Couleur texte (Tailwind)</label>
                <input required type="text" value={formData.color} onChange={e => setFormData({...formData, color: e.target.value})} className="w-full bg-slate-950 border border-white/10 rounded-lg p-3 text-white" />
              </div>
              <div>
                <label className="block text-slate-400 text-sm mb-1">Fond Icône (Tailwind)</label>
                <input required type="text" value={formData.bg} onChange={e => setFormData({...formData, bg: e.target.value})} className="w-full bg-slate-950 border border-white/10 rounded-lg p-3 text-white" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 text-sm mb-1">Clé d'accès (Optionnel : verrouille la vidéo)</label>
                <input type="text" value={formData.accessKey} onChange={e => setFormData({...formData, accessKey: e.target.value})} className="w-full bg-slate-950 border border-white/10 rounded-lg p-3 text-white" placeholder="Ex: SECRET123" />
              </div>
            </div>
          </div>
          <div className="mt-6 flex justify-end gap-3">
            <button type="button" onClick={() => setIsAdding(false)} className="px-4 py-2 text-slate-400 hover:text-white" disabled={isUploading}>Annuler</button>
            <button type="submit" disabled={isUploading} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg flex items-center gap-2">
              {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : null} Enregistrer
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {courses.map(course => (
          <div key={course.id} className="bg-slate-900 border border-white/10 p-5 rounded-xl flex justify-between">
            <div>
              <h3 className="text-white font-bold text-lg mb-1">{course.title}</h3>
              <p className="text-slate-400 text-sm mb-2">{course.description}</p>
              {course.price && <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-1 rounded">{course.price}</span>}
              {course.videoUrl && <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded ml-2">Avec Vidéo</span>}
            </div>
            <div className="flex gap-2 shrink-0">
              <button onClick={() => { setFormData({ ...course, videoUrl: course.videoUrl || '', price: course.price || '', actionUrl: course.actionUrl || '', coverPhoto: course.coverPhoto || '', accessKey: course.accessKey || '' }); setIsAdding(true); }} className="p-2 text-blue-400 hover:bg-blue-400/10 rounded-lg h-fit"><Edit2 className="w-5 h-5" /></button>
              <button onClick={() => handleDelete(course.id)} className="p-2 text-red-400 hover:bg-red-400/10 rounded-lg h-fit"><Trash2 className="w-5 h-5" /></button>
            </div>
          </div>
        ))}
        {courses.length === 0 && !isAdding && <div className="text-slate-500 col-span-2 text-center py-10">Aucune formation enregistrée.</div>}
      </div>
    </div>
  );
}
