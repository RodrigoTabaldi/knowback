import { randomUUID } from 'node:crypto';
import { MikroORM } from '@mikro-orm/postgresql';
import type { Transaction } from '@mikro-orm/core';
import { withTenantTransaction } from '../../organizations/infrastructure/tenant-transaction';
import { canTransitionInterview, type InterviewStatus } from '../domain/interview';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const reasons = new Set(['departure', 'role_change', 'vacation', 'leave', 'transfer', 'replacement', 'project_end']);

/** Interview metadata is private to its creator and subject. */
export class PostgresContinuity {
  constructor(private readonly orm: MikroORM) {}

  async list(organizationId: string, actorId: string): Promise<readonly { id: string; reason: string; status: string; can_edit: boolean }[]> {
    if (!uuid.test(organizationId) || !uuid.test(actorId)) throw new Error('Invalid request');
    const conn = this.orm.em.getConnection();
    return withTenantTransaction(this.orm, organizationId, async tx => {
      const membership = await conn.execute<{ user_id: string }[]>("select user_id from organization_memberships where organization_id = ? and user_id = ? and status = 'active'", [organizationId, actorId], 'all', tx);
      if (!membership.length) throw new Error('Forbidden');
      return conn.execute<{ id: string; reason: string; status: string; can_edit: boolean }[]>('select id, reason, status, subject_user_id = ? as can_edit from continuity_interviews where organization_id = ? and (subject_user_id = ? or created_by = ?) order by created_at desc, id limit 200', [actorId, organizationId, actorId, actorId], 'all', tx);
    });
  }

  async create(organizationId: string, actorId: string, subjectUserId: string, reason: string): Promise<string> {
    if (!uuid.test(organizationId) || !uuid.test(actorId) || !uuid.test(subjectUserId) || !reasons.has(reason)) throw new Error('Invalid request');
    const conn = this.orm.em.getConnection();
    return withTenantTransaction(this.orm, organizationId, async tx => {
      const members = await conn.execute<{ role: string }[]>("select role from organization_memberships where organization_id = ? and user_id = ? and status = 'active' for share", [organizationId, actorId], 'all', tx);
      if (!members.length || (subjectUserId !== actorId && !['owner', 'admin'].includes(members[0].role))) throw new Error('Forbidden');
      const subject = await conn.execute<{ user_id: string }[]>("select user_id from organization_memberships where organization_id = ? and user_id = ? and status = 'active' for share", [organizationId, subjectUserId], 'all', tx);
      if (!subject.length) throw new Error('Invalid request');
      const id = randomUUID();
      await conn.execute("insert into continuity_interviews (organization_id,id,subject_user_id,created_by,reason,status) values (?, ?, ?, ?, ?, 'draft')", [organizationId, id, subjectUserId, actorId, reason], 'run', tx);
      return id;
    });
  }

  private async interview(organizationId: string, actorId: string, interviewId: string, write: boolean, operation: (tx: Transaction, interview: { subject_user_id: string; status: InterviewStatus }) => Promise<void>): Promise<void> {
    if (!uuid.test(organizationId) || !uuid.test(actorId) || !uuid.test(interviewId)) throw new Error('Invalid request');
    const conn = this.orm.em.getConnection();
    await withTenantTransaction(this.orm, organizationId, async tx => {
      const memberLock = write ? ' for share' : '';
      const members = await conn.execute<{ user_id: string }[]>(`select user_id from organization_memberships where organization_id = ? and user_id = ? and status = 'active'${memberLock}`, [organizationId, actorId], 'all', tx);
      if (!members.length) throw new Error('Forbidden');
      const rowLock = write ? ' for update' : '';
      const rows = await conn.execute<{ subject_user_id: string; status: InterviewStatus }[]>(`select subject_user_id, status from continuity_interviews where organization_id = ? and id = ? and (subject_user_id = ? or created_by = ?)${rowLock}`, [organizationId, interviewId, actorId, actorId], 'all', tx);
      if (!rows.length || (write && rows[0].subject_user_id !== actorId)) throw new Error('Forbidden');
      await operation(tx, rows[0]);
    });
  }

  async transition(organizationId: string, actorId: string, interviewId: string, status: string): Promise<void> {
    await this.interview(organizationId, actorId, interviewId, true, async (tx, interview) => {
      if (!['in_progress', 'completed', 'cancelled'].includes(status) || !canTransitionInterview(interview.status, status as InterviewStatus)) throw new Error('Invalid request');
      await this.orm.em.getConnection().execute('update continuity_interviews set status = ? where organization_id = ? and id = ?', [status, organizationId, interviewId], 'run', tx);
    });
  }

  async addAnswer(organizationId: string, actorId: string, interviewId: string, question: string, answer: string): Promise<string> {
    const cleanQuestion = question.trim(), cleanAnswer = answer.trim();
    if (!cleanQuestion || cleanQuestion.length > 2000 || !cleanAnswer || cleanAnswer.length > 20000) throw new Error('Invalid request');
    let id = '';
    await this.interview(organizationId, actorId, interviewId, true, async (tx, interview) => {
      if (interview.status !== 'in_progress') throw new Error('Invalid request');
      id = randomUUID();
      await this.orm.em.getConnection().execute('insert into continuity_interview_answers (organization_id, interview_id, id, question, answer) values (?, ?, ?, ?, ?)', [organizationId, interviewId, id, cleanQuestion, cleanAnswer], 'run', tx);
    });
    return id;
  }

  async listAnswers(organizationId: string, actorId: string, interviewId: string): Promise<readonly { id: string; question: string; answer: string }[]> {
    let answers: { id: string; question: string; answer: string }[] = [];
    await this.interview(organizationId, actorId, interviewId, false, async tx => {
      answers = await this.orm.em.getConnection().execute<{ id: string; question: string; answer: string }[]>('select id, question, answer from continuity_interview_answers where organization_id = ? and interview_id = ? order by created_at, id limit 500', [organizationId, interviewId], 'all', tx);
    });
    return answers;
  }
}
