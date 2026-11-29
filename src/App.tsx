import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { Modal } from './Modal'
import { TabNameDialog } from './TabNameDialog'
import { formatDateTime, formatElapsed, getElapsedMinutes } from './time'
import { loadSettings, loadTabs, saveSettings, saveTabs } from './storage'
import {
  isDeletableTab,
  isValidTabName,
  normalizeTabName,
  tabsReducer,
  type Tab,
} from './tabs'

const UPDATE_INTERVAL_MS = 60_000

// 現在時刻を保持し、一定間隔と、画面が再び表示されたときに更新する
const useNow = () => {
  const [now, setNow] = useState(() => Temporal.Now.plainDateTimeISO())

  const refreshNow = useCallback(() => {
    setNow(Temporal.Now.plainDateTimeISO())
  }, [])

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshNow()
      }
    }

    const intervalId = setInterval(refreshNow, UPDATE_INTERVAL_MS)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      clearInterval(intervalId)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [refreshNow])

  return [now, refreshNow] as const
}

const App = () => {
  const [tabs, dispatch] = useReducer(tabsReducer, null, loadTabs)
  const [settings, setSettings] = useState(loadSettings)
  const [now, refreshNow] = useNow()
  const [editingTabId, setEditingTabId] = useState<string | null>(null)
  const [dateTime, setDateTime] = useState('')
  const [renamingTabName, setRenamingTabName] = useState('')
  const [tabName, setTabName] = useState('')
  const dialogRef = useRef<HTMLDialogElement>(null)
  const settingsDialogRef = useRef<HTMLDialogElement>(null)
  const addDialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    saveTabs(tabs)
  }, [tabs])

  useEffect(() => {
    saveSettings(settings)
  }, [settings])

  const editingTab = tabs.find((tab) => tab.id === editingTabId)
  const isRenamingTabNameValid = isValidTabName(renamingTabName)
  const isRenamingTabNameChanged =
    editingTab !== undefined &&
    normalizeTabName(renamingTabName) !== editingTab.name
  const canDeleteEditingTab =
    editingTab !== undefined && isDeletableTab(editingTab.id)

  const handleOpen = (tab: Tab) => {
    setEditingTabId(tab.id)
    setDateTime(
      Temporal.Now.plainDateTimeISO().toString({
        smallestUnit: 'minute',
      }),
    )

    dialogRef.current?.showModal()
  }

  const handleClose = () => {
    dialogRef.current?.close()
  }

  // 指定した日時を反映して、編集ダイアログを閉じる
  const confirmWith = (value: string) => {
    if (editingTabId === null) {
      return
    }
    dispatch({ type: 'setLastReadAt', id: editingTabId, value })
    refreshNow()
    handleClose()
  }

  const handleConfirm = () => {
    confirmWith(dateTime)
  }

  // 日時が変更されたとき。設定がオンで、日時が空でなければ、確定する
  const handleDateTimeChange = (value: string) => {
    setDateTime(value)
    if (settings.autoConfirm && value !== '') {
      confirmWith(value)
    }
  }

  // 編集ダイアログの上に、タブの設定ダイアログを重ねて開く
  const handleOpenSettings = () => {
    if (editingTab === undefined) {
      return
    }
    setRenamingTabName(editingTab.name)
    settingsDialogRef.current?.showModal()
  }

  const handleCloseSettings = () => {
    settingsDialogRef.current?.close()
  }

  // タブ名のみを反映する。編集ダイアログは、開いたままにする
  const handleRename = () => {
    if (
      editingTabId === null ||
      !isRenamingTabNameValid ||
      !isRenamingTabNameChanged
    ) {
      return
    }
    dispatch({
      type: 'rename',
      id: editingTabId,
      name: normalizeTabName(renamingTabName),
    })
    handleCloseSettings()
  }

  // 確認のうえ、タブを削除する。両方のダイアログを閉じる
  const handleDelete = () => {
    if (editingTab === undefined || !canDeleteEditingTab) {
      return
    }
    const message = `「${editingTab.name}」を削除しますか？この操作は取り消せません。`
    if (!window.confirm(message)) {
      return
    }
    dispatch({ type: 'remove', id: editingTab.id })
    handleCloseSettings()
    handleClose()
  }

  const handleOpenAdd = () => {
    setTabName('')
    addDialogRef.current?.showModal()
  }

  const handleCloseAdd = () => {
    addDialogRef.current?.close()
  }

  const handleAdd = () => {
    if (!isValidTabName(tabName)) {
      return
    }
    dispatch({
      type: 'add',
      id: crypto.randomUUID(),
      name: normalizeTabName(tabName),
    })
    handleCloseAdd()
  }

  return (
    <>
      <main className="tab-list">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className="tab-item"
            onClick={() => handleOpen(tab)}
          >
            <span className="tab-item-inner">
              <span className="tab-item-header">
                <span className="tab-item-name">{tab.name}</span>
                {tab.lastReadAt && (
                  <span className="tab-item-elapsed">
                    {formatElapsed(getElapsedMinutes(tab.lastReadAt, now))}
                  </span>
                )}
              </span>
              <span
                className={
                  tab.lastReadAt
                    ? 'tab-item-datetime'
                    : 'tab-item-datetime tab-item-datetime-empty'
                }
              >
                {tab.lastReadAt ? formatDateTime(tab.lastReadAt) : '未記録'}
              </span>
            </span>
          </button>
        ))}

        <button
          type="button"
          className="add-tab-button"
          onClick={handleOpenAdd}
        >
          タブを追加
        </button>
      </main>

      <Modal ref={dialogRef}>
        <h2 className="modal-title">タブの編集</h2>

        <div className="tab-name-row">
          <span className="tab-name-label">{editingTab?.name}</span>
          <button type="button" className="button" onClick={handleOpenSettings}>
            編集
          </button>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="date-time">
            日時
          </label>
          <input
            id="date-time"
            className="text-input datetime-input"
            type="datetime-local"
            value={dateTime}
            onChange={(event) => handleDateTimeChange(event.target.value)}
          />
          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={settings.autoConfirm}
              onChange={(event) =>
                setSettings({ ...settings, autoConfirm: event.target.checked })
              }
            />
            <span>日時を選んだら確定する（全タブ共通）</span>
          </label>
        </div>

        {!settings.autoConfirm && (
          <button
            type="button"
            className="button button-primary"
            onClick={handleConfirm}
            disabled={!dateTime}
          >
            確定
          </button>
        )}
      </Modal>

      <TabNameDialog
        ref={settingsDialogRef}
        title="タブの設定"
        inputId="edit-tab-name"
        name={renamingTabName}
        onNameChange={setRenamingTabName}
        submitLabel="変更"
        submitDisabled={!isRenamingTabNameValid || !isRenamingTabNameChanged}
        onSubmit={handleRename}
      >
        <button
          type="button"
          className="button button-danger"
          onClick={handleDelete}
          disabled={!canDeleteEditingTab}
        >
          タブを削除
        </button>
      </TabNameDialog>

      <TabNameDialog
        ref={addDialogRef}
        title="タブの追加"
        inputId="tab-name"
        name={tabName}
        onNameChange={setTabName}
        submitLabel="追加"
        submitDisabled={!isValidTabName(tabName)}
        onSubmit={handleAdd}
      />
    </>
  )
}

export default App
