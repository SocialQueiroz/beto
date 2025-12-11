// =====================================================
// UTILITY FUNCTIONS - Funções auxiliares globais
// =====================================================

/**
 * Verifica se há um usuário logado com dados válidos
 * @returns {boolean}
 */
export function hasValidUser() {
  const user = window.currentUser;
  return !!(user && user.id);
}

/**
 * Verifica se há uma empresa válida
 * @returns {boolean}
 */
export function hasValidCompany() {
  const user = window.currentUser;
  return !!(user && user.company && user.company.id);
}

/**
 * Retorna o ID do usuário atual ou null
 * @returns {string|null}
 */
export function getCurrentUserId() {
  return window.currentUser?.id || null;
}

/**
 * Retorna o ID da empresa atual ou null
 * @returns {string|null}
 */
export function getCurrentCompanyId() {
  return window.currentUser?.company?.id || null;
}

/**
 * Executa uma função apenas se houver usuário válido
 * @param {Function} fn - Função a executar
 * @param {Function} fallback - Função alternativa se não houver usuário
 */
export async function withValidUser(fn, fallback = null) {
  if (hasValidUser()) {
    return await fn(getCurrentUserId());
  } else if (fallback) {
    return await fallback();
  }
  return null;
}

/**
 * Executa uma função apenas se houver empresa válida
 * @param {Function} fn - Função a executar
 * @param {Function} fallback - Função alternativa se não houver empresa
 */
export async function withValidCompany(fn, fallback = null) {
  if (hasValidCompany()) {
    return await fn(getCurrentCompanyId());
  } else if (fallback) {
    return await fallback();
  }
  return null;
}

// Expor globalmente
window.hasValidUser = hasValidUser;
window.hasValidCompany = hasValidCompany;
window.getCurrentUserId = getCurrentUserId;
window.getCurrentCompanyId = getCurrentCompanyId;
