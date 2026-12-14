/** Invitation eligibility only; consumption must be atomic in persistent storage. */
export interface Invitation {
  readonly organizationId: string;
  readonly expiresAt: Date;
  readonly revokedAt: Date | null;
  readonly maxUses: number;
  readonly uses: number;
  readonly allowedEmailDomain: string | null;
  readonly approvalRequired: boolean;
}

export type InvitationEligibility = 'invalid' | 'pending_approval' | 'eligible';

export function invitationEligibility(
  invitation: Invitation,
  verifiedEmail: string,
  now: Date,
): InvitationEligibility {
  const domain = verifiedEmail.split('@');
  if (!invitation.organizationId || invitation.revokedAt !== null ||
      !Number.isFinite(now.getTime()) || !Number.isFinite(invitation.expiresAt.getTime()) ||
      invitation.expiresAt.getTime() <= now.getTime() ||
      !Number.isSafeInteger(invitation.maxUses) || invitation.maxUses < 1 ||
      !Number.isSafeInteger(invitation.uses) || invitation.uses < 0 ||
      invitation.uses >= invitation.maxUses ||
      domain.length !== 2 || !domain[0] || !domain[1] ||
      /\s/.test(verifiedEmail) ||
      (invitation.allowedEmailDomain !== null &&
        domain[1].toLowerCase() !== invitation.allowedEmailDomain.toLowerCase())) {
    return 'invalid';
  }
  return invitation.approvalRequired ? 'pending_approval' : 'eligible';
}
