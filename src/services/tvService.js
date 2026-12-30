import api from './axios.js'

export async function getTvContent() {
  const { data } = await api.get('/tv')
  return data
}

export async function getTvFeed() {
  const { data } = await api.get('/tv/feed')
  return data
}

export async function createTvContent(payload) {
  const { data } = await api.post('/tv', payload)
  return data
}

export async function updateTvContent(id, payload) {
  const { data } = await api.patch(`/tv/${id}`, payload)
  return data
}

export async function deleteTvContent(id) {
  const { data } = await api.delete(`/tv/${id}`)
  return data
}