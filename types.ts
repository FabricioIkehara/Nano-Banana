export enum Mode {
  Create = 'create',
  Edit = 'edit',
}

export enum CreateFunction {
  Free = 'free',
  Sticker = 'sticker',
  Text = 'text',
  Comic = 'comic',
  UltraRealistic = 'ultra-realistic',
}

export enum EditFunction {
  AddRemove = 'add-remove',
  Retouch = 'retouch',
  Style = 'style',
  Compose = 'compose',
}

export interface FunctionCardProps {
  id: CreateFunction | EditFunction;
  icon: string;
  name: string;
  isActive: boolean;
  onClick: () => void;
  requiresTwo?: boolean;
}
