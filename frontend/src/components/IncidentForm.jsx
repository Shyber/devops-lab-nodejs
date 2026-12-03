import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ErrorMessage } from './Feedback.jsx'

/** Controlled fields remain untouched if the POST fails. */
export default function IncidentForm ({ categories, onCreate }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const submitting = useRef(false)
  const availableCategories = categories.filter(category => category.active !== false)

  async function handleSubmit (event) {
    event.preventDefault()
    if (submitting.current) return
    setError('')
    const values = { title: title.trim(), description: description.trim(), categoryId: Number(categoryId) }
    if (values.title.length < 5 || values.title.length > 120 || values.description.length < 20 || values.description.length > 5000) {
      setError('Use 5–120 characters for the title and 20–5000 for the description.')
      return
    }
    if (!Number.isSafeInteger(values.categoryId) || !availableCategories.some(category => category.id === values.categoryId)) {
      setError('Choose an active category.')
      return
    }
    submitting.current = true
    setBusy(true)
    try {
      await onCreate(values)
    } catch (cause) {
      setError(cause.message || 'The incident could not be submitted. Your text has been kept.')
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  return (
    <form className='panel stack' onSubmit={handleSubmit} aria-label='Report an incident'>
      <ErrorMessage message={error} />
      <label className='field' htmlFor='incident-title'>
        Title
        <input id='incident-title' name='title' value={title} onChange={event => setTitle(event.target.value)} minLength={5} maxLength={120} required disabled={busy} placeholder='A short description of the issue' />
      </label>
      <label className='field' htmlFor='incident-category'>
        Category
        <select id='incident-category' name='categoryId' value={categoryId} onChange={event => setCategoryId(event.target.value)} required disabled={busy || availableCategories.length === 0}>
          <option value=''>Choose a category</option>
          {availableCategories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
      </label>
      <label className='field' htmlFor='incident-description'>
        Description
        <textarea id='incident-description' name='description' value={description} onChange={event => setDescription(event.target.value)} minLength={20} maxLength={5000} rows={7} required disabled={busy} aria-describedby='incident-description-help' placeholder='Explain what happened, where and when. Do not include passwords.' />
        <span className='muted' id='incident-description-help'>20–5000 characters. Include enough detail for the IT team to investigate.</span>
      </label>
      <div className='toolbar'>
        <button className='button' type='submit' disabled={busy || availableCategories.length === 0}>{busy ? 'Submitting…' : 'Submit incident'}</button>
        <Link className='button secondary' to='/incidents'>Cancel</Link>
      </div>
    </form>
  )
}
