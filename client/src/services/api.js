async function api(url, options = {}) {
  const token = localStorage.getItem('token')
  const headers = { ...options.headers }
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData

  if (isFormData) {
    delete headers['Content-Type']
    delete headers['content-type']
  } else if (!headers['Content-Type'] && !headers['content-type']) {
    headers['Content-Type'] = 'application/json'
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  return fetch(url, {
    ...options,
    headers,
  })
}

export default api
