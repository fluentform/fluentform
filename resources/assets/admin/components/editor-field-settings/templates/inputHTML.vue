<template>
    <el-form-item>
        <div slot="label">
            {{ listItem.label }}
            <el-tooltip v-if="listItem.help_text" popper-class="ff_tooltip_wrap" :content="listItem.help_text" placement="top">
                <i class="tooltip-icon el-icon-info"></i>
            </el-tooltip>
        </div>
        <wp-editor :height="180" :editorShortcodes="editorShortcodes" :guardCodeView="true" v-model="model" />
        <template v-if="listItem.hide_extra != 'yes'">
            <template v-if="has_payment">
                <p>{{ $t('You can use smart code for payment specific dynamic data:') }}</p>
                <ul style="list-style: disc;margin-left: 24px;margin-top: 0px;">
                    <li v-html="$t('%s: to show the cart summary', `<code>{dynamic.payment_summary}</code>`)"></li>
                    <li v-html="$t('%s: to display total payment amount', `<code>{payment_total}</code>`)"></li>
                </ul>
            </template>
            <div>
                <p>{{ $t('Dynamic SmartCodes') }}</p>
                <ul style="list-style: disc;margin-left: 24px;margin-top: 0px;">
                    <li v-html="$t('%s: to show data from any input', `<code>{dynamic.YOUR_INPUT_NAME}</code>`)"></li>
                </ul>
            </div>
        </template>
        <p v-if="listItem.inline_help_text" v-html="listItem.inline_help_text"></p>
    </el-form-item>
</template>

<script type="text/babel">
    import WpEditor from '../../../../common/_wp_editor';
    import each from 'lodash/each';

    export default {
        name: 'inputHTML',
        props: ['listItem', 'value', 'form_items', 'editItem'],
        components: {
            WpEditor
        },
        watch: {
            model() {
                this.$emit('input', this.model);
            }
        },
        computed: {
            editorShortcodes() {
                let groups = [];

                if (this.has_payment) {
                    groups.push({
                        title: this.$t('Payment'),
                        shortcodes: {
                            '{payment_total}': this.$t('Payment total'),
                            '{dynamic.payment_summary}': this.$t('Payment summary')
                        }
                    });
                }

                let fieldCodes = {};
                this.collectDynamicFields(this.form_items, fieldCodes);
                if (Object.keys(fieldCodes).length) {
                    groups.push({
                        title: this.$t('Field value'),
                        shortcodes: fieldCodes
                    });
                }

                return groups;
            }
        },
        data() {
            return {
                model: this.value,
                has_payment: window.FluentFormApp.form.has_payment == '1' || window.FluentFormApp.form.has_payment == 1
            }
        },
        methods: {
            collectDynamicFields(items, out) {
                each(items, (item) => {
                    if (item.element === 'container') {
                        each(item.columns, (column) => this.collectDynamicFields(column.fields, out));
                        return;
                    }
                    let name = item.attributes && item.attributes.name;
                    if (!name || (this.editItem && this.editItem.attributes && this.editItem.attributes.name === name)) {
                        return;
                    }
                    out['{dynamic.' + name + '}'] = (item.settings && (item.settings.label || item.settings.admin_field_label)) || name;
                });
            }
        }
    }
</script>
