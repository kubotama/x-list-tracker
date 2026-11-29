import type { ReactNode, Ref } from 'react'
import { Modal } from './Modal'
import { MAX_TAB_NAME_LENGTH } from './tabs'

type TabNameDialogProps = {
  ref: Ref<HTMLDialogElement>
  title: string
  // ラベルとの対応用。同時に存在するダイアログごとに、異なる値を渡す
  inputId: string
  name: string
  onNameChange: (name: string) => void
  submitLabel: string
  submitDisabled: boolean
  onSubmit: () => void
  // ボタンの下に表示する、追加の内容
  children?: ReactNode
}

// タブ名を入力するダイアログ。タブの追加や、タブ名の修正に使う
export const TabNameDialog = ({
  ref,
  title,
  inputId,
  name,
  onNameChange,
  submitLabel,
  submitDisabled,
  onSubmit,
  children,
}: TabNameDialogProps) => (
  <Modal ref={ref}>
    <h2 className="modal-title">{title}</h2>

    <div className="field">
      <label className="field-label" htmlFor={inputId}>
        名前
      </label>
      <input
        id={inputId}
        className="text-input"
        type="text"
        maxLength={MAX_TAB_NAME_LENGTH}
        value={name}
        onChange={(event) => onNameChange(event.target.value)}
      />
    </div>

    <button
      type="button"
      className="button button-primary"
      onClick={onSubmit}
      disabled={submitDisabled}
    >
      {submitLabel}
    </button>

    {children}
  </Modal>
)
