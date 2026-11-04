<template>
    <div class="dropdown_label_repeater">
        <div v-if="field && field.enable_map_all" class="dropdown_label_repeater_actions" style="margin-bottom: 10px;">
            <el-button size="mini" type="primary" plain icon="el-icon-magic-stick" @click="mapAllFields">
                {{ $t('Map all form fields') }}
            </el-button>
        </div>
        <table v-if="!loading" class="ff-table">
            <thead>
            <tr>
                <th>{{field.field_label ||  $t('Field Label')}}</th>
                <th>{{field.value_label ||  $t('Field Value')}}</th>
                <th></th>
            </tr>
            </thead>
            <tbody>
            <tr v-for="(item, itemIndex) in settings[field.key]" :key="'item_'+itemIndex">
                <td>
                    <el-input :placeholder="field.field_label || $t('Field Label')" v-model="item.label"></el-input>
                </td>
                <td>
                    <field-general
                        :editorShortcodes="editorShortcodes"
                        v-model="item.item_value"
                    ></field-general>
                </td>
                <td>
                    <action-btn>
                        <action-btn-add @click="addItemAfter(itemIndex)"></action-btn-add>
                        <action-btn-remove v-if="settings[field.key].length > 1" @click="removeItem(itemIndex)"></action-btn-remove>
                    </action-btn>
                </td>
            </tr>
            </tbody>
        </table>
    </div>
</template>

<script type="text/babel">
    import FieldGeneral from './_FieldGeneral';
    import ActionBtn from '@/admin/components/ActionBtn/ActionBtn.vue';
    import ActionBtnAdd from '@/admin/components/ActionBtn/ActionBtnAdd.vue';
    import ActionBtnRemove from '@/admin/components/ActionBtn/ActionBtnRemove.vue';

    export default {
        name: 'dropdown_label_repeater',
        props: ['settings', 'field', 'inputs', 'errors', 'editorShortcodes'],
        components: {
            FieldGeneral,
            ActionBtn,
            ActionBtnAdd,
            ActionBtnRemove
        },
        data() {
          return {
              loading: false
          }
        },
        methods: {
            addItemAfter(index) {
                this.loading = true;
                this.settings[this.field.key].splice( index + 1, 0, {
                    item_value: '',
                    label: ''
                });
                this.$nextTick(() => {
                    this.loading = false;
                });
            },
            removeItem(index) {
                this.loading = true;
                this.settings[this.field.key].splice(index, 1);
                this.$nextTick(() => {
                    this.loading = false;
                });
            },
            mapAllFields() {
                const rows = this.settings[this.field.key] || [];
                const used = {};
                rows.forEach((row) => {
                    const value = (row && row.item_value ? String(row.item_value) : '').trim();
                    if (value) {
                        used[value] = true;
                    }
                });

                const additions = [];
                (this.editorShortcodes || []).forEach((group) => {
                    const codes = (group && group.shortcodes) || {};
                    Object.keys(codes).forEach((code) => {
                        if (code.indexOf('{inputs.') === 0 && !used[code]) {
                            additions.push({label: codes[code], item_value: code});
                            used[code] = true;
                        }
                    });
                });

                if (!additions.length) {
                    return;
                }

                this.loading = true;
                const filled = rows.filter((row) => {
                    const label = (row && row.label ? String(row.label) : '').trim();
                    const value = (row && row.item_value ? String(row.item_value) : '').trim();
                    return label || value;
                });
                this.settings[this.field.key] = filled.concat(additions);
                this.$nextTick(() => {
                    this.loading = false;
                });
            }
        }
    }
</script>