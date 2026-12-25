/**
 * Outlet-type-specific visit checklists.
 * Strict business rule: MAXIMUM 5 questions per outlet.
 * Types match exact values present in data/outlets.csv:
 *   - Premium Reseller (111)
 *   - Mobile Specialist (222)
 *   - General Trade (444)
 *   - Multi-Yard (43)
 */

const CHECKLIST_BY_TYPE = {
  'Premium Reseller': [
    {
      id: 'sales_vs_last_month',
      question: 'How was iPhone sell-out compared with last month?',
      type: 'select',
      options: ['Higher (+10% or more)', 'About the same', 'Slightly lower', 'Significantly lower'],
      required: true
    },
    {
      id: 'demo_display',
      question: 'Are live demo units and Apple display standards intact?',
      type: 'yesno',
      required: true
    },
    {
      id: 'purchase_blocker',
      question: 'What is holding back higher order volume this month?',
      type: 'select',
      options: ['No blocker', 'Margin / scheme support', 'Credit limit', 'Stock / model availability', 'Local competitor pricing', 'Slow footfall'],
      required: false
    },
    {
      id: 'pending_payment',
      question: 'Is there any pending payment to review?',
      type: 'yesno',
      required: true
    },
    {
      id: 'next_order_date',
      question: 'When is the next replenishment order expected?',
      type: 'date',
      required: false
    }
  ],
  'Mobile Specialist': [
    {
      id: 'sales_vs_last_month',
      question: 'How was the outlet’s sales performance compared with last month?',
      type: 'select',
      options: ['Higher than last month', 'Same level', 'Lower than last month', 'No recent sales'],
      required: true
    },
    {
      id: 'purchase_blocker',
      question: 'What is preventing the outlet from purchasing more units?',
      type: 'select',
      options: ['No blocker', 'Better margin requested', 'Credit / cashflow', 'EMI / finance approval', 'Preferred SKU out of stock', 'Competitor scheme'],
      required: false
    },
    {
      id: 'pending_payment',
      question: 'Is there any pending payment or credit hold?',
      type: 'yesno',
      required: true
    },
    {
      id: 'promo_support',
      question: 'Does the outlet need stock or promotional support?',
      type: 'yesno',
      required: false
    },
    {
      id: 'next_order_date',
      question: 'When is the next order expected?',
      type: 'date',
      required: false
    }
  ],
  'General Trade': [
    {
      id: 'sales_vs_last_month',
      question: 'How did the shop perform against last month?',
      type: 'select',
      options: ['Better', 'Flat', 'Lower', 'Did not stock recently'],
      required: true
    },
    {
      id: 'purchase_blocker',
      question: 'Main reason blocking the next order?',
      type: 'select',
      options: ['Ready to order', 'Pending dues', 'Price / margin concern', 'Working capital tight', 'Low customer demand', 'Unsure'],
      required: false
    },
    {
      id: 'pending_payment',
      question: 'Any pending payment to collect today?',
      type: 'yesno',
      required: true
    },
    {
      id: 'stock_support',
      question: 'Does the shop need display or promotional material?',
      type: 'yesno',
      required: false
    },
    {
      id: 'next_order_date',
      question: 'Expected next order date',
      type: 'date',
      required: false
    }
  ],
  'Multi-Yard': [
    {
      id: 'sales_vs_last_month',
      question: 'How was multi-brand iPhone sell-through vs last month?',
      type: 'select',
      options: ['Strong growth', 'Steady', 'Declining', 'Inactive'],
      required: true
    },
    {
      id: 'share_blocker',
      question: 'What is holding back higher iPhone allocation?',
      type: 'select',
      options: ['No blocker', 'Competitor incentive higher', 'Margin / slab target', 'Credit limit across branches', 'Stock availability'],
      required: false
    },
    {
      id: 'pending_payment',
      question: 'Any pending payment across outlets/yards?',
      type: 'yesno',
      required: true
    },
    {
      id: 'promo_support',
      question: 'Need scheme clarification or promotional support?',
      type: 'yesno',
      required: false
    },
    {
      id: 'next_order_date',
      question: 'Expected next bulk order date',
      type: 'date',
      required: false
    }
  ]
};

export function getChecklistForOutletType(outletType) {
  const list = CHECKLIST_BY_TYPE[outletType] || CHECKLIST_BY_TYPE['General Trade'];
  return list.slice(0, 5);
}
