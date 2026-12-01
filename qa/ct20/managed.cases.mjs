import { test, expect, session, teamPath } from './harness.mjs';

test('perfil gerenciado mantém o registro e concede acesso somente à conta vinculada', async ({ rig }) => {
  const { coach, team } = await rig.setup(0);
  const other = await rig.register();
  const athlete = await rig.register('athlete');
  const path = '/teams/' + team.id + '/managed';
  const data = { name: 'Ana Local', birthDate: '2001-02-03', number: 7, position: 'Ala' };
  await rig.req(path, 'POST', data, other, 404);
  await rig.req(path, 'POST', data, athlete, 403);
  const profile = await rig.req(path, 'POST', data, coach, 201);
  const training = await rig.training({ team, coach }, 'Treino gerenciado', [{ athleteId: profile.id, present: true }]);
  const record = training.athletes[profile.id];
  await rig.req('/trainings/' + training.id + '/athletes/' + profile.id, 'PATCH', { present: false }, coach);
  const read = account => rig.req('/auth/me', 'GET', undefined, account);
  expect((await read(coach)).state.users.find(user => user.id === profile.id)).toMatchObject({ isManaged: true, email: null });
  expect((await read(other)).state.users.some(user => user.id === profile.id)).toBe(false);
  expect((await read(athlete)).state.trainings).toHaveLength(0);
  const link = path + '/' + profile.id + '/link';
  await rig.req(link, 'POST', { email: athlete.email }, other, 404);
  await rig.req(link, 'POST', { email: athlete.email }, coach);
  expect((await read(athlete)).state.trainings[0].athletes[athlete.user.id]).toMatchObject({ id: record.id, present: false });
  expect(await rig.prisma.trainingRecord.count({ where: { membershipId: profile.id } })).toBe(1);
  await rig.req(link, 'POST', { email: athlete.email }, coach, 404);
});

test('cadastro e vínculo pelo elenco vazio', async ({ rig, page }) => {
  const { coach, team } = await rig.setup(0);
  const account = await rig.register('athlete', 'Ana Conta');
  await session(page, coach, teamPath(team, '/athletes'));
  await page.getByRole('button', { name: 'Adicionar atleta manualmente' }).click();
  await page.getByLabel('Nome completo').fill('Ana Local');
  await page.getByLabel('Data de nascimento').fill('2001-02-03');
  await page.getByLabel('Número do uniforme').fill('7');
  await page.getByRole('combobox', { name: /Posição/ }).selectOption('Ala');
  await page.getByRole('button', { name: 'Adicionar ao elenco' }).click();
  await page.getByRole('button', { name: /Ana Local.*Sem conta/ }).click();
  await page.getByRole('button', { name: 'Vincular a uma conta real' }).click();
  await page.getByLabel('E-mail da conta do atleta').fill(account.email);
  await page.getByRole('button', { name: 'Confirmar vínculo' }).click();
  await expect(page.getByRole('heading', { name: 'Ana Conta' })).toBeVisible();
  await expect(page.getByText('Sem conta', { exact: true })).toHaveCount(0);
});
