import { useEffect, useState, type FormEvent } from 'react';
import axiosClient from '../../api/axiosClient';
import type { IMovie } from '../../types';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Modal } from '../../components/common/Modal';
import './ManageMoviesPage.css';

type MovieForm = Omit<IMovie, '_id' | 'slug' | 'createdAt' | 'updatedAt'>;
const empty: MovieForm = { title: '', description: '', director: '', cast: [], genres: [], duration: 90, releaseDate: '', status: 'now_showing', posterUrl: '', trailerUrl: '', rating: 8 };
const errorMessage = (e: unknown) => e instanceof Error ? e.message : 'Đã xảy ra lỗi';

export const ManageMoviesPage = () => {
  const [movies, setMovies] = useState<IMovie[]>([]); 
  const [form, setForm] = useState<MovieForm>(empty); 
  const [editing, setEditing] = useState<IMovie | null>(null); 
  const [open, setOpen] = useState(false); 
  const [error, setError] = useState(''); 
  const [busy, setBusy] = useState(false);

  const load = async () => { 
    try { 
      const { data } = await axiosClient.get('/movies'); 
      setMovies(Array.isArray(data.data) ? data.data : []); 
    } catch (e) { 
      setError(errorMessage(e)); 
    } 
  };
  useEffect(() => { 
    void load(); 
  }, []);
  const start = (movie?: IMovie) => { 
    setEditing(movie || null); 
    setForm(movie ? { ...movie } : empty); 
    setError(''); 
    setOpen(true); 
  };
  const submit = async (e: FormEvent) => { 
    e.preventDefault(); 
    setBusy(true); 
    setError(''); 
    try { 
      const payload = { 
        ...form, 
        cast: typeof form.cast === 'string' 
        ? (form.cast as unknown as string).split(',').map(x => x.trim()).filter(Boolean) : form.cast, 
        genres: typeof form.genres === 'string' ? (form.genres as unknown as string).split(',').map(x => x.trim()).filter(Boolean) : form.genres }; 
        if (editing) await axiosClient.put(`/movies/${editing._id}`, payload); 
        else await axiosClient.post('/movies', payload); 
        setOpen(false); await load(); 
      } catch (err) { 
        setError(errorMessage(err)); 
      } finally { 
        setBusy(false); 
      } 
    };
  const remove = async (movie: IMovie) => { 
    if (!window.confirm(`Xóa phim “${movie.title}”?`)) 
      return; 
    try { 
      await axiosClient.delete(`/movies/${movie._id}`); 
      await load(); 
    } catch (e) { 
      window.alert(errorMessage(e)); 
    } 
  };
  return (
    <section className="manage-movies-page">
      <div style={
        {display:'flex',justifyContent:'space-between',alignItems:'center',gap:16,flexWrap:'wrap'}}>
          <h1 className="manage-movies-page__title">
            Quản lý phim
          </h1>
          <Button onClick={() => start()}>
            Thêm phim</Button>
      </div>
      {error && !open && <p role="alert">{error}</p>}
      <div style={{overflowX:'auto',marginTop:20}}>
        <table style={{width:'100%',borderCollapse:'collapse',textAlign:'left'}}>
          <thead>
            <tr>
              {['Poster','Tên phim','Thời lượng','Khởi chiếu','Trạng thái',''].map(x=>
                <th key={x} style={{padding:10,borderBottom:'1px solid var(--border-line)'}}>
                  {x}
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {movies.map(m=>
              <tr key={m._id}>
                <td style={{padding:10}}>
                  <img src={m.posterUrl} alt="" style={{width:48,height:68,objectFit:'cover',borderRadius:6}}/>
                </td>
                <td style={{padding:10}}>               
                  {m.title}
                </td>
                <td style={{padding:10}}>
                  {m.duration} phút
                </td>
                <td style={{padding:10}}>
                    {new Date(m.releaseDate).toLocaleDateString('vi-VN')}
                </td>
                <td style={{padding:10}}>
                      {m.status === 'now_showing' ? 'Đang chiếu' : 'Sắp chiếu'}
                </td>
                <td style={{padding:10,whiteSpace:'nowrap'}}>
                    <Button variant="outline" size="sm" onClick={()=>start(m)}>
                      Sửa
                    </Button> 
                    <Button variant="outline" size="sm" onClick={()=>void remove(m)}>
                      Xóa
                    </Button>
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {!movies.length && <p>Chưa có phim.</p>}
      </div>
      <Modal isOpen={open} onClose={
        ()=>setOpen(false)} title={editing ? 'Sửa phim' : 'Thêm phim'
        }>
          <form onSubmit={submit} style={{display:'grid',gap:12,padding:16,maxHeight:'70vh',overflowY:'auto'}}>
            <Input label="Tên phim" required value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/>
            <Input label="Mô tả" required value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/>
            <Input label="Đạo diễn" required value={form.director} onChange={e=>setForm({...form,director:e.target.value})}/>
            <Input label="Diễn viên (phân cách dấu phẩy)" required value={Array.isArray(form.cast)?form.cast.join(', '):''} onChange={e=>setForm({...form,cast:e.target.value.split(',').map(x=>x.trim())})}/>
            <Input label="Thể loại (phân cách dấu phẩy)" value={form.genres.join(', ')} onChange={e=>setForm({...form,genres:e.target.value.split(',').map(x=>x.trim()).filter(Boolean)})}/>
            <Input label="Thời lượng (phút)" type="number" min="1" required value={form.duration} onChange={e=>setForm({...form,duration:Number(e.target.value)})}/>
            <Input label="Ngày khởi chiếu" type="date" required value={String(form.releaseDate).slice(0,10)} onChange={e=>setForm({...form,releaseDate:e.target.value})}/>
            <Input label="URL poster" type="url" required value={form.posterUrl} onChange={e=>setForm({...form,posterUrl:e.target.value})}/>
            <Input label="URL trailer YouTube" value={form.trailerUrl} onChange={e=>setForm({...form,trailerUrl:e.target.value})}/>
            <label>Trạng thái
              <select value={form.status} onChange={e=>setForm({...form,status:e.target.value as MovieForm['status']})}>
                <option value="now_showing">Đang chiếu</option>
                <option value="coming_soon">Sắp chiếu</option>
              </select>
            </label>
            {error&&<p role="alert">{error}</p>}
            <Button type="submit" isLoading={busy}>
              {editing?'Lưu thay đổi':'Tạo phim'}
            </Button>
          </form>
        </Modal>
      </section>);
};
