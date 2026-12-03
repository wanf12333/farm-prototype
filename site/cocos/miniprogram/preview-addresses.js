const sample = {
  id: 'preview', name: '示例收件人', phone: '', regionText: '演示农场',
  text: '服务点（示例地址）', primary: true
};
let addresses = [{ ...sample }], form, lastId = 0, formError = '';

export function backFromAddressForm() {
  if (!form) return false;
  form = undefined;
  formError = '';
  return true;
}

export function addressRows() {
  return addresses.map(row => ({
    ...row, recipient: row.name, detail: row.regionText + row.text, isDefault: row.primary,
    phoneDisplay: row.phone ? row.phone.slice(0,3) + '****' + row.phone.slice(-4) : ''
  }));
}

export function addressData() {
  const rows = addressRows();
  return {
    rows, defaultAddresses: rows.filter(row => row.primary), otherAddresses: rows.filter(row => !row.primary),
    addressesLoaded: true, addressMode: form ? form.id ? 'edit' : 'add' : '',
    formOpen: Boolean(form), form: form && { ...form, region: [], codes: [] }, formError,
    canImportAddress: false, canImportPhone: false
  };
}

export function updateAddressField(key, value) {
  if (form && ['name','phone','text','primary'].includes(key)) form[key] = value;
}

export function addressAction(name, element, note) {
  if (name === 'add' || name === 'edit') {
    form = name === 'add' ? { name: '', phone: '', text: '', regionText: '', primary: !addresses.length }
      : { ...addresses.find(row => row.id === element.dataset.id) };
    formError = '';
  } else if (name === 'remove' && form?.id) {
    addresses = addresses.filter(row => row.id !== form.id);
    if (addresses.length && !addresses.some(row => row.primary)) addresses[0].primary = true;
    backFromAddressForm();
  } else if (name === 'save' && form) {
    if (!form.name.trim() || !form.text.trim()) {
      formError = '请填写收货人和详细地址。';
      return true;
    }
    const saved = { ...form, id: form.id || 'sample-' + ++lastId };
    addresses = addresses.filter(row => row.id !== saved.id);
    if (saved.primary) addresses = addresses.map(row => ({ ...row, primary: false }));
    if (!addresses.length) saved.primary = true;
    addresses.push(saved);
    backFromAddressForm();
    note('已保存到当前演示页面');
  } else if (name === 'chooseLocation') {
    note('地图选位置需在微信内打开');
    return false;
  } else if (name === 'region' && form) {
    form.regionText = '演示农场';
  } else return false;
  return true;
}
