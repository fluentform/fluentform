<template>
    <div class="wpf_entry_value">
        <el-row
            v-for="(row, index) in getChunk(dataItems[itemKey])"
            :gutter="10"
            :key="index"
            style="margin-bottom: 10px;"
        >
            <el-col v-for="(file, index) in row" :md="6" :key="index">
                <a v-if="isOwnImage(file)" :href="safeUrl(file)" target="_blank" class="input-image">
                    <img :src="safeUrl(file)" alt="">
                </a>
                <a v-else :href="safeUrl(file)" target="_blank" rel="noopener noreferrer">{{ fileName(file) }}</a>
            </el-col>
        </el-row>
    </div>
</template>

<script type="text/babel">
    export default {
        name: 'EntryImageList',
        props: ['itemKey', 'dataItems'],
        methods: {
            getChunk(items, chunkSize = 4) {
                if(typeof items == 'string') {
                    return [[items]];
                }
                return items ? _ff.chunk(items, chunkSize) : [];
            },
            // SECURITY (FINDING-23): block javascript:/data:/vbscript: schemes on the submitted
            // upload value before binding it into :href/:src (see FilesList.vue).
            safeUrl(url) {
                if (!url) {
                    return '';
                }
                if (/^\s*(javascript|data|vbscript):/i.test(String(url))) {
                    return '#';
                }
                return url;
            },
            // A submitted value is any URL the submitter typed; only load images from this site's own hosts,
            // so a forged value cannot make the admin's browser call another server.
            isOwnImage(url) {
                const ownHosts = (window.fluent_forms_global_var && window.fluent_forms_global_var.entry_image_hosts) || [];
                let parsed;
                try {
                    parsed = new URL(String(url), window.location.href);
                } catch (e) {
                    return false;
                }
                const isWeb = parsed.protocol === 'http:' || parsed.protocol === 'https:';

                return isWeb && ownHosts.indexOf(parsed.hostname.toLowerCase()) !== -1;
            },
            fileName(url) {
                const name = String(url).split(/[?#]/)[0].split('/').pop() || String(url);
                // A forged value can hold a broken %-sequence, which decodeURIComponent() throws on.
                try {
                    return decodeURIComponent(name);
                } catch (e) {
                    return name;
                }
            }
        }
    }
</script>