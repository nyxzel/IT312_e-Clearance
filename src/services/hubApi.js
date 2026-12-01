import apiClient, { unwrapEnvelope } from './api'

/**
 * Typed service wrappers around the DNSC e-Clearance Hub REST API (/api/v1/).
 * Teammates can import these directly inside their Vue views without duplicating URLs.
 */
export const hubApi = {
  // --- Auth & Context ---
  async login(username, password) {
    const res = await apiClient.post('login/', { username, password })
    return unwrapEnvelope(res.data)
  },
  async getHubMe() {
    const res = await apiClient.get('hub/me/')
    return unwrapEnvelope(res.data)
  },
  async logout(refresh) {
    const res = await apiClient.post('logout/', { refresh })
    return unwrapEnvelope(res.data)
  },

  // --- Admin: Integration & Automation ---
  async syncRegistrar() {
    const res = await apiClient.post('hub/sync/registrar/')
    return unwrapEnvelope(res.data)
  },
  async uploadDropFolder(dataFile, manifestFile) {
    const form = new FormData()
    form.append('data_file', dataFile)
    form.append('manifest_file', manifestFile)
    const res = await apiClient.post('hub/drop-folder/upload/', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return unwrapEnvelope(res.data)
  },
  async getRejectLogs(source = '') {
    const params = source ? { source } : {}
    const res = await apiClient.get('hub/reports/reject-log/', { params })
    return unwrapEnvelope(res.data)
  },
  async getAuditLogs(action = '') {
    const params = action ? { action } : {}
    const res = await apiClient.get('hub/audit-logs/', { params })
    return unwrapEnvelope(res.data)
  },

  // --- Staff & Admin: Clearances ---
  async getStudents(filters = {}) {
    const params = {}
    if (filters.status) params.status = filters.status
    if (filters.office) params.office = filters.office
    if (filters.office_status) params.office_status = filters.office_status
    if (filters.search) params.search = filters.search
    const res = await apiClient.get('hub/students/', { params })
    return unwrapEnvelope(res.data)
  },
  async getHoldSummary() {
    const res = await apiClient.get('hub/reports/hold-summary/')
    return unwrapEnvelope(res.data)
  },
  async placeHold(itemId, remarks, amountDue = '0.00') {
    const res = await apiClient.patch(`hub/clearance/${itemId}/hold/`, {
      remarks,
      amount_due: amountDue,
    })
    return unwrapEnvelope(res.data)
  },
  async clearItem(itemId, remarks = 'Signed off by office staff.') {
    const res = await apiClient.patch(`hub/clearance/${itemId}/clear/`, { remarks })
    return unwrapEnvelope(res.data)
  },

  // --- Student & Public ---
  async getStudentClearance(studentId) {
    const res = await apiClient.get(`hub/students/${encodeURIComponent(studentId)}/clearance/`)
    return unwrapEnvelope(res.data)
  },
  async getStudentSlip(studentId) {
    const res = await apiClient.get(`hub/students/${encodeURIComponent(studentId)}/slip/`)
    return unwrapEnvelope(res.data)
  },
  async verifySlip(token) {
    const res = await apiClient.get(`hub/verify-slip/${encodeURIComponent(token)}/`)
    return unwrapEnvelope(res.data)
  },
  async getDeadline(days = 10, startDate = '') {
    const params = { days }
    if (startDate) params.start_date = startDate
    const res = await apiClient.get('hub/deadline/', { params })
    return unwrapEnvelope(res.data)
  },

  // --- Reports Export (CSV / JSON / XML) ---
  async getReportJson(maskId = true) {
    const res = await apiClient.get('hub/reports/clearance/', {
      params: { format: 'json', mask_id: String(maskId) },
    })
    return unwrapEnvelope(res.data)
  },
  async downloadReportFile(format = 'csv', maskId = true) {
    const res = await apiClient.get('hub/reports/clearance/', {
      params: { format, mask_id: String(maskId) },
      responseType: 'blob',
    })
    return res.data
  },
}
