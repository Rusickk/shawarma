import { devMock } from '../lib/telegram';

const SESSION_KEY = 'dev_mock_role';

export function setupMock(): void {
  const params = new URLSearchParams(window.location.search);
  const param = params.get('mock');

  if (param === 'off') {
    sessionStorage.removeItem(SESSION_KEY);
    devMock.user = null;
    console.info('[Mock] выключен');
    return;
  }

  if (param === 'client' || param === 'admin') {
    sessionStorage.setItem(SESSION_KEY, param);
  }

  const role = sessionStorage.getItem(SESSION_KEY);
  if (role === 'admin') {
    devMock.user = { id: 999999, first_name: 'Оператор (Mock)' };
    console.info('[Mock] активна роль: admin (id=999999)');
  } else if (role === 'client') {
    devMock.user = { id: 111111, first_name: 'Клиент (Mock)' };
    console.info('[Mock] активна роль: client (id=111111)');
  }
}
