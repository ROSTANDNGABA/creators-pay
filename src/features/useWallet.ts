/**
 * features/useWallet — espace financier créateur.
 * queryKeys identiques à l'existant : ['creator-dashboard'], ['transactions', id],
 * ['withdrawals', id]. Le retrait reste 100 % RPC (request_creator_withdrawal) :
 * le client ne touche ni wallet ni transactions en écriture.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  getCreatorDashboard,
  getCreatorTransactions,
  getCreatorWithdrawals,
  requestWithdrawal,
  type CreatorDashboard,
} from '@/services/walletService';
import type { Transaction, Withdrawal } from '@/types/database';

export function useCreatorDashboard(enabled = true) {
  return useQuery<CreatorDashboard>({
    queryKey: ['creator-dashboard'],
    queryFn: () => getCreatorDashboard(),
    enabled,
  });
}

export function useCreatorTransactions(creatorId?: string) {
  return useQuery({
    queryKey: ['transactions', creatorId ?? ''],
    queryFn: () => getCreatorTransactions(creatorId as string),
    enabled: !!creatorId,
  });
}

export function useCreatorWithdrawals(creatorId?: string) {
  return useQuery({
    queryKey: ['withdrawals', creatorId ?? ''],
    queryFn: () => getCreatorWithdrawals(creatorId as string),
    enabled: !!creatorId,
  });
}

export interface WithdrawalVariables {
  amountXaf: number;
  paymentMethod: 'mtn_momo' | 'orange_money';
  accountReference: string;
}

export function useRequestWithdrawal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: WithdrawalVariables) =>
      requestWithdrawal({
        amount_xaf: vars.amountXaf,
        payment_method: vars.paymentMethod,
        account_reference: vars.accountReference,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['creator-dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['withdrawals'] });
      void queryClient.invalidateQueries({ queryKey: ['transactions'] });
    },
  });
}

export type { Transaction, Withdrawal, CreatorDashboard };
