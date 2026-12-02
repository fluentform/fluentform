import sanitizeHtml from '../common/sanitizeHtml';

jQuery(document).ready(function () {

    // ios hack to keep the recaptcha on viewport on success
    window.fluentFormrecaptchaSuccessCallback = function (response) {
        if (window.innerWidth < 768 && (/iPhone|iPod/.test(navigator.userAgent) && !window.MSStream)) {
            var el = jQuery('.g-recaptcha').filter(function (i, el) {
                return grecaptcha.getResponse(i) == response;
            });
            if (el.length) {
                jQuery('html, body').animate({
                    scrollTop: el.first().offset().top - (jQuery(window).height() / 2)
                }, 0);
            }
        }
    };

    /**
     * Custom Error/Exception
     */
    window.ffValidationError = (function () {
        var ffValidationError = function () { };
        ffValidationError.prototype = Object.create(Error.prototype);
        ffValidationError.prototype.constructor = ffValidationError;
        return ffValidationError;
    })();

    window.ff_helper = {
        numericVal: function ($el) {
            if ($el.hasClass('ff_numeric')) {
                let formatConfig = JSON.parse($el.attr('data-formatter'));
                return currency($el.val(), formatConfig).value;
            }
            return $el.val() || 0;
        },
        formatCurrency($el, value) {
            if ($el.hasClass('ff_numeric')) {
                let formatConfig = JSON.parse($el.attr('data-formatter'));
                return currency(value, formatConfig).format();
            }
            return value;
        }
    };

    (function (fluentFormVars, $) {

        if (!fluentFormVars) {
            fluentFormVars = {};
        }

        fluentFormVars.stepAnimationDuration = parseInt(fluentFormVars.stepAnimationDuration);

        var fluentFormAppStore = {};

        /**
         * Ticking "Other" makes its free text mandatory. Left empty, the
         * submitted `__ff_other_<field>__` marker is stored raw and then prints
         * verbatim in entry details, emails and PDFs.
         */
        var ffOtherOptionGuard = {
            INPUT_SUFFIX: '__ff_other_input__',

            /** Must stay in lockstep with the PHP marker (Helper, Checkable, Converter). */
            markerFor: function (fieldName) {
                return '__ff_other_' + fieldName + '__';
            },

            isIncomplete: function (checkedValues, fieldName, otherText, hasOtherInput) {
                if (!hasOtherInput || !Array.isArray(checkedValues)) {
                    return false;
                }
                if (-1 === checkedValues.indexOf(this.markerFor(fieldName))) {
                    return false;
                }

                return '' === String(null === otherText || undefined === otherText ? '' : otherText).trim();
            },

            check: function (el) {
                var type = String(el.prop('type') || '').toLowerCase();

                if ('checkbox' !== type && 'radio' !== type) {
                    return false;
                }

                var rawName = String(el.prop('name') || '');
                var fieldName = rawName.replace('[]', '');
                var $scope = el.closest('form');
                var $otherInput = $scope.find('[name="' + fieldName + this.INPUT_SUFFIX + '"]');

                // Every ticked input: .val() on a checked set returns only the
                // first, which let "Item 1" before "Other" slip past.
                var checkedValues = $scope.find('[name="' + rawName + '"]:checked').map(function () {
                    return this.value;
                }).get();

                return this.isIncomplete(checkedValues, fieldName, $otherInput.val(), $otherInput.length > 0);
            },

            /** The Other text input for a checkable element, if the field has one. */
            inputFor: function (el) {
                var fieldName = String(el.prop('name') || '').replace('[]', '');

                return el.closest('form').find('[name="' + fieldName + this.INPUT_SUFFIX + '"]');
            },

            /**
             * Selecting Other makes its free text mandatory, so the text input —
             * not the checkable — is the control needing correction. Reflect that
             * for assistive tech instead of only flagging the checkbox/radio.
             */
            setAriaRequired: function ($input, required) {
                if (!$input || !$input.length) {
                    return;
                }
                if (required) {
                    $input.attr('aria-required', 'true');
                } else {
                    $input.removeAttr('aria-required');
                    this.clearAriaInvalid($input);
                }
            },

            clearAriaInvalid: function ($input) {
                if ($input && $input.length) {
                    $input.removeAttr('aria-invalid').removeAttr('aria-describedby');
                }
            },

            /** Point the input at its rendered error and move focus there. */
            markAriaInvalid: function ($, $input, $error, focus) {
                if (!$input || !$input.length) {
                    return;
                }

                $input.attr('aria-invalid', 'true');

                if ($error && $error.length) {
                    var errorId = $error.attr('id');
                    if (!errorId) {
                        errorId = 'ff_other_error_' + (String($input.attr('name') || 'field').replace(/[^A-Za-z0-9_-]/g, '_'));
                        $error.attr('id', errorId);
                    }
                    $input.attr('aria-describedby', errorId);
                }

                if (focus) {
                    $input.trigger('focus');
                }
            },

            /** Per-field message from Checkable.php; '' lets the caller fall back. */
            message: function (el) {
                var type = String(el.prop('type') || '').toLowerCase();

                if ('checkbox' !== type && 'radio' !== type) {
                    return '';
                }

                var fieldName = String(el.prop('name') || '').replace('[]', '');
                var $wrapper = el.closest('form')
                    .find('.ff-other-input-wrapper[data-field="' + fieldName + '"]');

                return String($wrapper.attr('data-required-message') || '').trim();
            }
        };

        window.fluentFormApp = function ($theForm) {
            var formInstanceSelector = $theForm.attr('data-form_instance');
            // Sanitize the selector - only allow alphanumeric, underscore and hyphen
            formInstanceSelector = formInstanceSelector ? formInstanceSelector.replace(/[^a-zA-Z0-9_-]/g, '') : '';
            var formObj = window['fluent_form_' + formInstanceSelector];
            var form = (formObj && typeof formObj === 'object') ? formObj : null;
            if (!form) {
                console.log('No Fluent form JS vars found!');
                return false;
            }

            if (fluentFormAppStore[formInstanceSelector]) {
                return fluentFormAppStore[formInstanceSelector];
            }

            if (!fluentFormVars.ajaxUrl) {
                fluentFormVars.ajaxUrl = form.ajaxUrl || window.ajaxurl;
            }

            var formId = form.form_id_selector;
            var formSelector = '.' + formInstanceSelector;

            // Helper function to get translated submission messages
            function getSubmissionMessage(key, fallback) {
                const messagesVar = 'fluentform_submission_messages_' + form.id;
                if (window[messagesVar] && window[messagesVar][key]) {
                    return window[messagesVar][key];
                }
                return fallback;
            }

            /**
             * Form Handler module
             * @param  validator Factory
             * @return void
             */
            return (function (validator) {

                var globalValidators = {};

                var isSending = false;
                /**
                 * Register all the event handlers
                 *
                 * @return void
                 */
                var initFormHandlers = function () {
                    registerFormSubmissionHandler();
                    maybeInlineForm();
                    initInlineErrorItems();
                    // Must bind after initInlineErrorItems — that handler clears the
                    // group's error on change, and would wipe a limit reported first.
                    initSelectionLimitFeedback();
                    $theForm.removeClass('ff-form-loading').addClass('ff-form-loaded');

                    $theForm.on('show_element_error', function (e, data) {
                        showErrorBelowElement(data.element, data.message);
                    });
                };

                var getTheForm = function () {
                    return $('body').find('form' + formSelector);
                };

                var maybeInlineForm = function () {
                    if ($theForm.hasClass('ff-form-inline')) {
                        $theForm.find('button.ff-btn-submit').css('height', '50px');
                    }
                };

                var fireUpdateSlider = function (goBackToStep, animDuration, isScrollTop = true, actionType = 'next') {
                    $theForm.trigger('update_slider', {
                        goBackToStep: goBackToStep,
                        animDuration: animDuration,
                        isScrollTop: isScrollTop,
                        actionType: actionType
                    });
                };

                var fireGlobalBeforeSendCallbacks = function ($theForm, formData) {
                    const processItemsDeferred = [];
                    const processFunctions = globalValidators;

                    if ($theForm.hasClass('ff_has_v3_recptcha')) {
                        processFunctions.ff_v3_recptcha = function ($theForm, formData) {
                            var dfd = jQuery.Deferred();
                            let siteKey = $theForm.data('recptcha_key');
                            grecaptcha.execute(siteKey, { action: 'submit' }).then((token) => {
                                formData['data'] += '&' + jQuery.param({
                                    'g-recaptcha-response': token
                                });
                                dfd.resolve();
                            });
                            return dfd.promise();
                        }
                    }

                    jQuery.each(processFunctions, (itemKey, item) => {
                        processItemsDeferred.push(item($theForm, formData));
                    });

                    return jQuery.when.apply(jQuery, processItemsDeferred);
                }

                var submissionAjaxHandler = function ($theForm) {
                    try {
                        var $inputs = $theForm
                            .find(':input').filter(function (i, el) {
                                // Ignore repeater container
                                if ($(el).attr('data-type') === 'repeater_container') {
                                    if ($(el).closest('.ff-repeater-container').hasClass('ff_excluded')) {
                                        return false;
                                    }
                                    if ($(this).closest('.has-conditions').hasClass('ff_excluded')) {
                                        $(this).val('');
                                    }
                                    return true;
                                }
                                return !$(el).closest('.has-conditions').hasClass('ff_excluded');
                            });

                        validate($inputs);

                        // Serialize form data
                        var inputsData = $inputs.serializeArray();
                        // data names array
                        var inputsDataNames = inputsData.map(item => item.name);

                        // Ignore checkbox and radio which one inside table like checkable-grid, net-promoter-score etc
                        $inputs = $inputs.filter(function () {
                            return !$(this).closest('.ff-el-input--content').find('table').length;
                        });
                        // Keep track of checkbox and radio groups that have been processed
                        var processedGroups = {};
                        // Add empty value for unchecked checkboxes and radio buttons
                        $inputs.each(function () {
                            var name = $(this).attr('name');
                            if (!inputsDataNames.includes(name)) {
                                if ($(this).is(':checkbox') || $(this).is(':radio')) {
                                    if (!processedGroups[name] && !$theForm.find('input[name="' + name + '"]:checked').length) {
                                        inputsData.push({ name, value: '' });
                                        processedGroups[name] = true;
                                    }
                                }
                            }
                        });
                        // Convert inputsData array to serialized string
                        var serializedData = $.param($.map(inputsData, function (input) {
                            return { name: input.name, value: input.value };
                        }));
                        var formData = {
                            data: serializedData,
                            action: 'fluentform_submit',
                            form_id: $theForm.data('form_id')
                        };

                        let hasFiles = false;
                        $.each($theForm.find('[type=file]'), function (index, fileInput) {
                            var params = {}, fileInputName = fileInput.name + '[]';
                            params[fileInputName] = [];

                            $(fileInput)
                                .closest('div')
                                .find('.ff-uploaded-list')
                                .find('.ff-upload-preview[data-src]')
                                .each(function (i, div) {
                                    params[fileInputName][i] = $(this).data('src');
                                });

                            $.each(params, function (k, v) {
                                if (v.length) {
                                    var obj = {};
                                    obj[k] = v;
                                    formData['data'] += '&' + $.param(obj);
                                    hasFiles = true;
                                }
                            });
                        });

                        // check if file is uploading
                        if ($theForm.find('.ff_uploading').length) {
                            let errorHtml = $('<div/>', {
                                'class': 'error text-danger'
                            });

                            let cross = $('<span/>', {
                                class: 'error-clear',
                                html: '&times;',
                                click: (e) => $(formSelector + '_errors').html('')
                            });

                            let text = $('<span/>', {
                                class: 'error-text',
                                text: getSubmissionMessage('file_upload_in_progress', 'File upload in progress. Please wait...')
                            });
                            return $(formSelector + '_errors').html(errorHtml.append(text, cross)).show();
                        }

                        // Init reCaptcha if available.
                        if ($theForm.find('.ff-el-recaptcha.g-recaptcha').length) {
                            const grecaptchaWidgetId = $theForm.find('.ff-el-recaptcha.g-recaptcha').data('g-recaptcha_widget_id');
                            if (typeof grecaptchaWidgetId !== "undefined") {
                                formData['data'] += '&' + $.param({
                                    'g-recaptcha-response': grecaptcha.getResponse(grecaptchaWidgetId)
                                });
                            }
                        }

                        // Init hCaptcha if available.
                        if ($theForm.find('.ff-el-hcaptcha.h-captcha').length) {
                            const hcaptchaWidgetId = $theForm.find('.ff-el-hcaptcha.h-captcha').data('h-captcha_widget_id');
                            if (typeof hcaptchaWidgetId !== "undefined") {
                                formData['data'] += '&' + $.param({
                                    'h-captcha-response': hcaptcha.getResponse(hcaptchaWidgetId)
                                });
                            }
                        }

                        // Init turnstile if available.
                        if ($theForm.find('.ff-el-turnstile.cf-turnstile').length) {
                            const turnstileWidgetId = $theForm.find('.ff-el-turnstile.cf-turnstile').data('cf-turnstile_widget_id');
                            if (typeof turnstileWidgetId !== "undefined") {
                                formData['data'] += '&' + $.param({
                                    'cf-turnstile-response': turnstile.getResponse(turnstileWidgetId)
                                });
                            }
                        }

                        $(formSelector + '_success').remove();
                        $(formSelector + '_errors').html('');
                        $theForm.find('.error').html('');
                        $theForm.parent().find('.ff-errors-in-stack').hide();

                        fireGlobalBeforeSendCallbacks($theForm, formData).then(() => {
                            showFormSubmissionProgress($theForm);
                            sendData($theForm, formData);
                        });
                    } catch (e) {
                        if (!(e instanceof ffValidationError)) {
                            throw e;
                        }
                        $theForm.trigger('fluentform_validation_failed', {
                            form: $theForm,
                            response: e.messages
                        });
                        showErrorMessages(e.messages);
                        markIncompleteOtherInputs();
                        scrollToFirstError(350);
                    }
                };

                /**
                 * `nextAction` handlers that send the visitor away to finish offsite
                 * after the entry is saved, e.g. Stripe hosted checkout.
                 */
                const OFFSITE_REDIRECT_ACTIONS = ['stripeRedirectToCheckout', 'normalRedirect'];

                /**
                 * Dispatch the public `fluentform_form_submitted` DOM event.
                 *
                 * A native CustomEvent with its own name, so jQuery handlers bound to the
                 * older `fluentform_submission_success` event are not called twice.
                 *
                 * Target: the <form> element. It bubbles, so a single listener on
                 * `document` receives it for every form on the page.
                 *
                 * detail.formId     {number}      The form's ID. Stable across page loads and versions.
                 * detail.instanceId {string}      Tells copies apart when one form is on a page twice.
                 * detail.entryId    {number|null} The saved entry's ID.
                 * detail.response   {object}      The raw AJAX response.
                 *
                 * Dispatched once the entry is saved and before the form is reset or hidden.
                 * Not dispatched on validation errors, or when the server flags the
                 * submission as spam (`skip_success_event`).
                 */
                var dispatchSubmissionSuccessEvent = function ($theForm, res) {
                    const formEl = $theForm[0];
                    const data = (res && res.data) || {};

                    if (!formEl || data.skip_success_event) {
                        return;
                    }

                    let entryId = data.insert_id;
                    if (!entryId && data.result && typeof data.result === 'object') {
                        entryId = data.result.insert_id;
                    }

                    formEl.dispatchEvent(new CustomEvent('fluentform_form_submitted', {
                        bubbles: true,
                        detail: {
                            formId: parseInt(form.id, 10),
                            instanceId: $theForm.attr('data-form_instance') || '',
                            entryId: entryId ? parseInt(entryId, 10) : null,
                            response: res
                        }
                    }));
                };

                var sendData = function ($theForm, formData) {
                    function addParameterToURL(param) {
                        let _url = fluentFormVars.ajaxUrl;
                        _url += (_url.split('?')[1] ? '&' : '?') + param;
                        return _url;
                    }

                    const ajaxRequestUrl = addParameterToURL('t=' + Date.now());

                    if (isSending) {
                        return;
                    }

                    let responseData;

                    isSending = true;

                    $.post(ajaxRequestUrl, formData)
                        .then(function (res) {
                            if (!res || !res.data || !res.data.result) {
                                // This is an error
                                $theForm.trigger('fluentform_submission_failed', {
                                    form: $theForm,
                                    response: res
                                });
                                showErrorMessages(res);
                                return;
                            }
                            responseData = res;
                            if (res.data.append_data) {
                                addHiddenData(res.data.append_data);
                            }

                            if (res.data.nextAction) {
                                // The entry is already saved when the visitor leaves for an offsite
                                // checkout, and no success response comes back to this page after it.
                                // Inline flows (e.g. Stripe SCA) are excluded: they come back through
                                // sendData() and dispatch on the final success response.
                                if (OFFSITE_REDIRECT_ACTIONS.indexOf(res.data.actionName) !== -1) {
                                    dispatchSubmissionSuccessEvent($theForm, res);
                                }

                                $theForm.trigger('fluentform_next_action_' + res.data.nextAction, {
                                    form: $theForm,
                                    response: res
                                });
                                return;
                            }

                            // Public, documented event. Dispatched before the form is reset or
                            // hidden, so listeners can still read the submitted values.
                            dispatchSubmissionSuccessEvent($theForm, res);

                            // @deprecated Older events, kept for backwards compatibility.
                            // New code should listen to the native `fluentform_form_submitted` event.
                            $theForm.triggerHandler('fluentform_submission_success', {
                                form: $theForm,
                                config: form,
                                response: res
                            });

                            jQuery(document.body).trigger('fluentform_submission_success', {
                                form: $theForm,
                                config: form,
                                response: res
                            });

                            const customSuccessEvent = new CustomEvent('fluentform_submission_success', {
                                detail: {
                                    form: $theForm[0],
                                    config: form,
                                    response: res
                                }
                            });
                            document.dispatchEvent(customSuccessEvent);

                            if ('redirectUrl' in res.data.result) {
                                if (res.data.result.message) {
                                    $('<div/>', {
                                        'id': formId + '_success',
                                        'class': 'ff-message-success',
                                        'role': 'status',
                                        'aria-live': 'polite'
                                    })
                                        .html(sanitizeHtml(res.data.result.message))
                                        .insertAfter($theForm)
                                        .focus()
                                        ;
                                    $theForm.find('.ff-el-is-error').removeClass('ff-el-is-error');
                                }

                                // Hide progress after a short delay to handle file downloads
                                setTimeout(() => {
                                    hideFormSubmissionProgress($theForm);
                                }, 500);

                                location.href = res.data.result.redirectUrl;
                                return;
                            } else {
                                const successMsgId = formId + '_success';
                                const successMsgSelector = '#' + successMsgId;
                                if ($(successMsgSelector).length) {
                                    $(successMsgSelector).slideUp('fast');
                                }
                                $('<div/>', {
                                    'id': successMsgId,
                                    'class': 'ff-message-success',
                                    'role': 'status',
                                    'aria-live': 'polite'
                                })
                                    .html(sanitizeHtml(res.data.result.message))
                                    .insertAfter($theForm)
                                    .focus()
                                    ;

                                $theForm.find('.ff-el-is-error').removeClass('ff-el-is-error');

                                if (res.data.result.action == 'hide_form') {
                                    $theForm.hide().addClass('ff_force_hide');
                                    $theForm[0].reset();
                                } else {
                                    jQuery(document.body).trigger('fluentform_reset', [$theForm, form]);
                                    $theForm[0].reset();
                                }

                                // Scroll to success msg if not in viewport
                                const successMsg = $(successMsgSelector);
                                if (successMsg.length && !isElementInViewport(successMsg[0])) {
                                    $('html, body').animate({
                                        scrollTop: successMsg.offset().top - (!!$('#wpadminbar') ? 32 : 0) - 20
                                    }, fluentFormVars.stepAnimationDuration);
                                }
                            }
                        })
                        .fail(function (res) {

                            $theForm.trigger('fluentform_submission_failed', {
                                form: $theForm,
                                response: res
                            });


                            const customFailedEvent = new CustomEvent('fluentform_submission_failed', {
                                detail: {
                                    form: $theForm[0],
                                    response: res,
                                    config: form
                                }
                            });
                            document.dispatchEvent(customFailedEvent);


                            if (!res || !res.responseJSON || !(res.responseJSON.data || res.responseJSON.errors)) {

                                showErrorMessages(res.responseText);
                                return;
                            }
                            responseData = res;

                            if (res.responseJSON.append_data) {
                                addHiddenData(res.responseJSON.append_data);
                            }

                            showErrorMessages(res.responseJSON.errors || res.responseJSON.data);

                            scrollToFirstError(350);

                            if ($theForm.find('.fluentform-step').length) {
                                var step = $theForm
                                    .find('.error')
                                    .not(':empty:first')
                                    .closest('.fluentform-step');

                                if (step.length) {
                                    let goBackToStep = step.index();
                                    fireUpdateSlider(
                                        goBackToStep, fluentFormVars.stepAnimationDuration, false
                                    );
                                }
                            }

                            hideFormSubmissionProgress($theForm);
                        })
                        .always(function (res) {
                            isSending = false;

                            if (responseData?.data?.result?.hasOwnProperty('redirectUrl')) {
                                return;
                            }
                            hideFormSubmissionProgress($theForm);
                            // reset reCaptcha if available.
                            if (window.grecaptcha) {
                                const grecaptchaWidgetId = $theForm.find('.ff-el-recaptcha.g-recaptcha').data('g-recaptcha_widget_id');
                                if (typeof grecaptchaWidgetId !== "undefined") {
                                    grecaptcha.reset(grecaptchaWidgetId);
                                }
                            }
                            if (window.hcaptcha) {
                                let hcaptchaWidgetId = $theForm.find('.ff-el-hcaptcha.h-captcha').data('h-captcha_widget_id');
                                if (typeof hcaptchaWidgetId !== "undefined") {
                                    hcaptcha.reset(hcaptchaWidgetId);
                                }
                            }
                            if (window.turnstile) {
                                let turnstileWidgetId = $theForm.find('.ff-el-turnstile.cf-turnstile').data('cf-turnstile_widget_id');
                                if (typeof turnstileWidgetId !== "undefined") {
                                    turnstile.reset(turnstileWidgetId);
                                }
                            }
                        });
                }

                var showFormSubmissionProgress = function ($form) {
                    $form.addClass('ff_submitting');
                    $form
                        .find('.ff-btn-submit')
                        .addClass('disabled')
                        .addClass('ff-working')
                        .prop('disabled', true);
                };

                var hideFormSubmissionProgress = function ($form) {
                    $form.removeClass('ff_submitting');
                    $form
                        .find('.ff-btn-submit')
                        .removeClass('disabled')
                        .removeClass('ff-working')
                        .attr('disabled', false);
                    $theForm.parent().find('.ff_msg_temp').remove();
                }

                var formResetHandler = function ($this) {
                    if ($('.ff-step-body', $theForm).length) {
                        fireUpdateSlider(0, fluentFormVars.stepAnimationDuration, false);
                    }
                    $this.find('.ff-el-repeat .ff-t-cell').each(function () {
                        $(this).find('input').not(':first').remove();
                    });

                    $this
                        .find('.ff-el-repeat .ff-el-repeat-buttons-list')
                        .find('.ff-el-repeat-buttons')
                        .not(':first')
                        .remove();

                    // reset image type checkbox and radio field
                    let checkedTypeInputs = $this.find('input[type=checkbox],input[type=radio]');
                    if (checkedTypeInputs.length) {
                        checkedTypeInputs.each((index, el) => {
                            el = $(el);
                            if (!el.prop('defaultChecked')) {
                                el.closest('.ff-el-form-check.ff_item_selected').removeClass('ff_item_selected');
                            } else {
                                el.closest('.ff-el-form-check').addClass('ff_item_selected');
                            }
                        })
                    }

                    $this.find('input[type=file]').closest('div').find('.ff-uploaded-list').html('')
                        .end().closest('div')
                        .find('.ff-upload-progress')
                        .addClass('ff-hidden')
                        .find('.ff-el-progress-bar')
                        .css('width', '0%');

                    let rangeSliders = $this.find('input[type="range"]');
                    if (rangeSliders.length) {
                        rangeSliders.each((index, rangeSlider) => {
                            rangeSlider = $(rangeSlider);

                            rangeSlider.val(rangeSlider.data('calc_value')).change();
                        })
                    }

                    $.each(form.conditionals, function (fieldName, field) {
                        $.each(field.conditions, function (index, condition) {
                            reset(getElement(condition.field));
                        });
                    });
                };

                /**
                 * Register form submission event handler
                 *
                 * @return void
                 */
                var registerFormSubmissionHandler = function () {

                    if ($theForm.attr('data-ff_reinit') == 'yes') {
                        return;
                    }

                    $(document).on('submit', formSelector, function (e) {
                        e.preventDefault();
                        if (window.ff_sumitting_form) {
                            return;
                        }
                        window.ff_sumitting_form = true;

                        setTimeout(() => {
                            window.ff_sumitting_form = false;
                        }, 1500);

                        submissionAjaxHandler($(this));
                    });

                    $(document).on('reset', formSelector, function (e) {
                        formResetHandler($(this))
                    });

                    $(document).on('keydown', formSelector + ' input[type="radio"], ' + formSelector + ' input[type="checkbox"]', function (e) {
                        if (e.key === 'Enter') {
                            e.preventDefault();

                            // For radio buttons, just check it
                            if ($(this).attr('type') === 'radio') {
                                $(this).prop('checked', true);
                            }
                            // For checkboxes, toggle the checked state
                            else if ($(this).attr('type') === 'checkbox') {
                                $(this).prop('checked', !$(this).prop('checked'));
                            }

                            // Trigger change event for both types
                            $(this).trigger('change');
                            e.stopPropagation();
                            return false;
                        }
                    });
                };

                /**
                 * Reset the form to initial state
                 * @param  {jQuery} el
                 * @return {void}
                 */
                var reset = function (el) {
                    var type = el.prop('type');
                    if (type == undefined) return;

                    if (type == 'checkbox' || type == 'radio') {
                        el.each(function (i, el) {
                            var $this = $(this);
                            $this.prop('checked', $this.prop('defaultChecked'));
                        });
                    } else if (type.startsWith('select')) {
                        el.find('option').each(function (i, el) {
                            var $this = $(this);
                            $this.prop('selected', $this.prop('defaultSelected'));
                        });
                    } else {
                        el.val(el.prop("defaultValue"));
                    }
                    el.trigger('change');
                };

                /**
                 * Scroll viewport to the first error message position
                 * @param  {int} animDuration
                 * @return void
                 */
                var scrollToFirstError = function (animDuration) {
                    var errorSetting = form['settings']['layout']['errorMessagePlacement'];
                    if (errorSetting && errorSetting != 'stackToBottom') {
                        var firstError = $theForm.find('.ff-el-is-error').first();
                        if (firstError.length && !isElementInViewport(firstError[0])) {
                            $('html, body').delay(animDuration).animate({
                                scrollTop: firstError.offset().top - (!!$('#wpadminbar') ? 32 : 0) - 20
                            }, animDuration);
                        }
                    }
                };

                /**
                 * Show error if element is out of viewport
                 * @param  {HTMLElement} el
                 * @return {Boolean}
                 */
                var isElementInViewport = function (el) {
                    if (!el) {
                        return true;
                    }
                    var rect = el.getBoundingClientRect();
                    return (
                        rect.top >= 0 &&
                        rect.left >= 0 &&
                        rect.bottom <= $(window).height() &&
                        rect.right <= $(window).width()
                    );
                };

                /**
                 * Validate inputs
                 *
                 * @param  elements jQueryObject target
                 * @return void
                 * @throes error
                 */
                var validate = function (elements) {
                    if (!elements.length) {
                        elements = $('form.frm-fluent-form').find(':input').not(':button').filter(function (i, el) {
                            return !$(el).closest('.has-conditions').hasClass('ff_excluded');
                        });
                    }

                    elements.each((i, el) => {
                        $(el).closest('.ff-el-group').removeClass('ff-el-is-error').find('.error').remove();
                    });

                    validator().validate(elements, form.rules);

                };

                var addFieldValidationRule = function (elName, ruleName, rule) {
                    if (!form.rules[elName]) {
                        form.rules[elName] = {};
                    }
                    form.rules[elName][ruleName] = rule;
                }
                var removeFieldValidationRule = function (elName, ruleName) {
                    if (!(elName in form.rules)) {
                        return;
                    }
                    if (ruleName in form.rules[elName]) {
                        delete form.rules[elName][ruleName];
                    }
                }

                /**
                 * Show form validation errors
                 * @param  {object} errors
                 * @return void
                 */
                /**
                 * Runs after the errors render: the error element only exists by
                 * then, and aria-describedby needs its id.
                 */
                var markIncompleteOtherInputs = function () {
                    var focused = false;

                    $theForm.find('.ff-other-option input[type="checkbox"], .ff-other-option input[type="radio"]')
                        .each(function () {
                            var el = $(this);
                            var $input = ffOtherOptionGuard.inputFor(el);

                            if (!ffOtherOptionGuard.check(el)) {
                                ffOtherOptionGuard.clearAriaInvalid($input);
                                return;
                            }

                            var name = String(el.prop('name') || '').replace('[]', '');
                            var $error = $theForm.find('.error-text[data-name="' + el.prop('name') + '"]').closest('.error');
                            if (!$error.length) {
                                $error = el.closest('.ff-el-group').find('.error').first();
                            }
                            if (!$error.length) {
                                $error = $theForm.parent().find('.ff-errors-in-stack .error').first();
                            }

                            ffOtherOptionGuard.markAriaInvalid($, $input, $error, !focused);
                            focused = true;
                        });
                };

                var showErrorMessages = function (errors) {
                    var errorStack = $theForm.parent().find('.ff-errors-in-stack');
                    errorStack.empty();

                    if (!errors) {
                        return;
                    }

                    if (typeof errors == 'string') {
                        showErrorInStack({ 'error': [errors] });
                        return;
                    }

                    var errorSetting = form['settings']['layout']['errorMessagePlacement'];
                    if (!errorSetting || errorSetting == 'stackToBottom') {
                        showErrorInStack(errors);
                        return false;
                    }

                    $theForm.find('.error').empty();
                    $theForm.find('.ff-el-group').removeClass('ff-el-is-error');
                    $.each(errors, function (element, messages) {
                        if (typeof messages == 'string') {
                            messages = [messages];
                        }
                        $.each(messages, function (rule, message) {
                            showErrorBelowElement(element, message);
                        });
                    });
                };

                /**
                 * Show validation errors all in a stack
                 * @param  {object} errors
                 * @return void
                 */
                /**
                 * @param {object} errors
                 * @param {object} options  { scroll: false } to render without
                 *                          moving the page — see the guard below
                 */
                var showErrorInStack = function (errors, options) {
                    var $theForm = getTheForm();
                    var errorStack = $theForm.parent().find('.ff-errors-in-stack');

                    if (!errors) {
                        return;
                    }

                    if ($.isEmptyObject(errors)) {
                        return;
                    }

                    $.each(errors, function (elementName, errorObject) {
                        if (typeof errorObject == 'string') {
                            errorObject = [errorObject];
                        }
                        $.each(errorObject, function (index, errorString) {
                            var errorHtml = $('<div/>', {
                                'class': 'error text-danger'
                            });
                            var cross = $('<span/>', {
                                class: 'error-clear',
                                html: '&times;'
                            });
                            var text = $('<span/>', {
                                class: 'error-text',
                                'data-name': getElement(elementName).attr('name'),
                                html: errorString
                            });
                            errorHtml.attr('role', 'alert');
                            errorHtml.append(text, cross);
                            $(document.body).trigger('fluentform_error_in_stack', { form: $theForm, element: getElement(elementName), message: text });
                            errorStack.append(errorHtml).show();
                        });

                        var element = getElement(elementName);
                        if (element) {
                            var name = element.attr('name');
                            element.attr('aria-invalid', 'true');
                            var el = $('[name=\'' + name + '\']', $theForm).first();
                            if (el) {
                                el.closest('.ff-el-group').addClass('ff-el-is-error');
                            }
                        }
                    });

                    // On submit the visitor has left the fields behind, so moving
                    // them to the errors is the point. For live feedback it is the
                    // opposite: they are looking at the options and the fix is to
                    // untick one, so pulling the page away mid-correction is worse
                    // than saying nothing.
                    var shouldScroll = !options || false !== options.scroll;

                    if (shouldScroll && !isElementInViewport(errorStack[0])) {
                        $('html, body').animate({
                            scrollTop: errorStack.offset().top - 100
                        }, 350);
                    }

                    errorStack
                        .on('click', '.error-clear', function () {
                            $(this).closest('div').remove();
                            errorStack.hide();
                        })
                        .on('click', '.error-text', function () {
                            var el = $(`[name='${$(this).data('name')}']`, $theForm).first();
                            $('html, body').animate({
                                scrollTop: el.offset() && el.offset().top - 100
                            }, 350, _ => el.focus());
                        });
                };

                /**
                 * Show validation error/message beside the element
                 * @param  {string} element
                 * @param  {string} message
                 * @return void
                 */
                var showErrorBelowElement = function (element, message) {
                    var el, div;
                    el = getElement(element);
                    if (!el.length) {
                        showErrorInStack([message]);
                        return;
                    }
                    el.attr('aria-invalid', 'true');
                    div = $('<div/>', { class: 'error text-danger' });
                    div.attr('role', 'alert');
                    el.closest('.ff-el-group').addClass('ff-el-is-error');
                    if (el.closest('.ff-el-input--content').length) {
                        el.closest('.ff-el-input--content').find('div.error').remove();
                        $(document.body).trigger('fluentform_error_below_element', { form: $theForm, element: el, message: message });
                        el.closest('.ff-el-input--content').append(div.html(sanitizeHtml(message)));
                    } else {
                        el.find('div.error').remove();
                        el.append(div.text(message));
                    }
                };

                var initInlineErrorItems = function () {
                    $theForm.find('.ff-el-group,.ff_repeater_table, .ff_repeater_container').on('change', 'input,select,textarea', function () {
                        if (window.ff_disable_error_clear) {
                            return;
                        }

                        $(this).attr('aria-invalid', 'false');

                        var errorSetting = form['settings']['layout']['errorMessagePlacement'];
                        if (errorSetting || errorSetting != 'stackToBottom') {
                            var $parent = $(this).closest('.ff-el-group');
                            if ($parent.hasClass('ff-el-is-error')) {
                                $parent.removeClass('ff-el-is-error').find('.error.text-danger').remove();
                            }
                        }
                    });
                };

                /**
                 * Report a breached selection limit as it happens, rather than at
                 * submit like every other rule — the visitor has already made the
                 * pick. The pick is allowed to land: disabling the remaining
                 * options would drop them out of the tab order.
                 *
                 * @return void
                 */
                var initSelectionLimitFeedback = function () {
                    var limitRules = ['min_selection', 'max_selection'];

                    // Every input, not just checkboxes — an "Other" text box belongs
                    // to the group beside it, and changing it clears the group error.
                    $theForm.on('change', 'input, select', function () {
                        var changed = $(this);
                        var rawName = String(changed.prop('name') || '');

                        if (!rawName) {
                            return;
                        }

                        var name = rawName
                            .replace('[]', '')
                            .replace(/__ff_other_input__$/, '');
                        var fieldRules = (form.rules || {})[name];

                        if (!fieldRules) {
                            return;
                        }

                        var hasLimit = limitRules.some(function (ruleName) {
                            return fieldRules[ruleName] && fieldRules[ruleName].value;
                        });

                        if (!hasLimit) {
                            return;
                        }

                        // Count the field's own options, not the element that changed.
                        var el = changed;

                        if (rawName !== name && rawName !== name + '[]') {
                            var $owner = $theForm.find('[name="' + name + '[]"]');
                            el = $owner.length ? $owner.first() : changed;
                        }

                        var $group = el.closest('.ff-el-group');
                        var $stack = $theForm.parent().find('.ff-errors-in-stack');

                        // Only this field's error — a change here should not wipe
                        // what another field is still reporting. Skipped entirely
                        // when a consumer has asked for errors to be left alone.
                        if (!window.ff_disable_error_clear) {
                            $group.removeClass('ff-el-is-error').find('.error.text-danger').remove();
                            $group.find('[aria-invalid="true"]').attr('aria-invalid', 'false');
                            $stack
                                .find('.error-text[data-name="' + el.prop('name') + '"]')
                                .closest('.error.text-danger')
                                .remove();

                            if (!$stack.children().length) {
                                $stack.hide();
                            }
                        }

                        // Limits only — running `required` against a group still
                        // being filled in would scold the visitor mid-answer.
                        var breached = null;
                        var limitChecker = validator();

                        $.each(limitRules, function (index, ruleName) {
                            var rule = fieldRules[ruleName];

                            if (!breached && rule && rule.value && !limitChecker[ruleName](el, rule)) {
                                breached = rule;
                            }
                        });

                        if (breached) {
                            // `message`, not `global_message` — the server already
                            // resolved the live global wording into it, so this
                            // matches what submit would report for the same rule.
                            //
                            // Placement is honoured the way showErrorMessages does
                            // it, but without its form-wide clear: a keystroke here
                            // must not wipe another field's error.
                            var placement = ((form.settings || {}).layout || {}).errorMessagePlacement;

                            if (!placement || 'stackToBottom' == placement) {
                                var stackError = {};
                                stackError[name] = [breached.message];

                                showErrorInStack(stackError, { scroll: false });
                            } else {
                                showErrorBelowElement(name, breached.message);
                            }
                        }
                    });
                };

                /**
                 * Resolve a dom element as jQuery object
                 *
                 * @param  string name
                 * @return jQuery instance
                 */
                var getElement = function (name) {
                    var $theForm = getTheForm();
                    var el = $("[data-name='" + name + "']", $theForm);
                    el = el.length ? el : $("[name='" + name + "']", $theForm);
                    return el.length ? el : $("[name='" + name + "[]']", $theForm);
                };

                var turnstilePending = null;
                var invokeTurnstile = function (callback, reset = false) {
                    if (turnstilePending) {
                        // Keep an explicit reset when ordinary render events arrive later.
                        if (reset || !turnstilePending.reset) {
                            turnstilePending.callback = callback;
                        }
                        turnstilePending.reset = turnstilePending.reset || reset;
                        turnstilePending.check();
                        return;
                    }

                    if (typeof window.turnstile?.render === 'function') {
                        callback();
                        return;
                    }

                    var waitingForm = $theForm[0];
                    var pending = turnstilePending = { callback, reset, delay: 100, timer: null };
                    var onLoad = function (event) {
                        if (event.target.tagName === 'SCRIPT') {
                            pending.check();
                        }
                    };
                    pending.check = function () {
                        window.clearTimeout(pending.timer);
                        var connected = waitingForm && waitingForm.isConnected;
                        var available = typeof window.turnstile?.render === 'function';
                        if (!connected || available) {
                            document.removeEventListener('load', onLoad, true);
                            turnstilePending = null;
                            if (connected) {
                                pending.callback();
                            }
                            return;
                        }
                        // Readiness may follow load by any duration; back off, never drop it.
                        pending.timer = window.setTimeout(pending.check, pending.delay);
                        pending.delay = Math.min(pending.delay * 2, 1000);
                    };
                    document.addEventListener('load', onLoad, true);
                    pending.check();
                };

                var reinitExtras = function () {
                    // reCAPTCHA
                    if ($theForm.find('.ff-el-recaptcha.g-recaptcha').length && window.grecaptcha && typeof window.grecaptcha.ready === 'function') {
                        window.grecaptcha.ready(function () {
                            $theForm.find('.ff-el-recaptcha.g-recaptcha').each(function () {
                                var $el = $(this);
                                if (!resetCaptcha('g-recaptcha', $el, grecaptcha.reset)) {
                                    renderCaptcha('g-recaptcha', $el, grecaptcha.render);
                                }
                            });
                        });
                    }

                    // Turnstile
                    if ($theForm.find('.ff-el-turnstile.cf-turnstile').length) {
                        invokeTurnstile(function () {
                            $theForm.find('.ff-el-turnstile.cf-turnstile').each(function () {
                                var $el = $(this);
                                if (!resetCaptcha('cf-turnstile', $el, turnstile.reset)) {
                                    renderCaptcha('cf-turnstile', $el, turnstile.render);
                                }
                            });
                        }, true);
                    }

                    // hCaptcha
                    if ($theForm.find('.ff-el-hcaptcha.h-captcha').length && window.hcaptcha) {
                        $theForm.find('.ff-el-hcaptcha.h-captcha').each(function () {
                            var $el = $(this);
                            if (!resetCaptcha('h-captcha', $el, hcaptcha.reset)) {
                                renderCaptcha('h-captcha', $el, hcaptcha.render);
                            }
                        });
                    }
                };

                var initTriggers = function () {
                    $theForm = getTheForm();
                    jQuery(document.body).trigger('fluentform_init', [$theForm, form]);
                    jQuery(document.body).trigger('fluentform_init_' + form.id, [$theForm, form]);
                    $theForm.trigger('fluentform_init_single', [this, form]);
                    $theForm.find('input.ff-el-form-control').on('keypress', function (e) {
                        return e.which !== 13;
                    });
                    $theForm.data('is_initialized', 'yes');

                    $theForm.find('input.ff-read-only').each(function () {
                        $(this).attr({
                            'tabindex': '-1',
                            'readonly': 'readonly'
                        });
                    });

                    $theForm.find('.ff-el-tooltip').on('mouseenter', function (event) {
                        let content = $(this).data('content');
                        let $popContent = $('.ff-el-pop-content');
                        if (!$popContent.length) {
                            $('<div/>', {
                                class: 'ff-el-pop-content'
                            }).appendTo(document.body);
                            $popContent = $('.ff-el-pop-content');
                        }
                        $popContent.html(sanitizeHtml(content));
                        const formWidth = $theForm.innerWidth() - 20;
                        $popContent.css('max-width', formWidth);

                        const iconLeft = $(this).offset().left;
                        const contentWidth = $popContent.outerWidth();
                        const contentHeight = $popContent.outerHeight();

                        let tipLeftPosition = iconLeft - (contentWidth / 2) + 10;


                        if (tipLeftPosition < 15) {
                            tipLeftPosition = 15;
                        }

                        $popContent.css('top', $(this).offset().top - contentHeight - 5);
                        $popContent.css('left', tipLeftPosition);
                    });
                    $theForm.find('.ff-el-tooltip').on('mouseleave', function () {
                        $('.ff-el-pop-content').remove();
                    });

                    $(document).on('lity:open', function () {
                        window.turnstile?.remove?.();
                        mayBeRenderCaptchas();
                    });

                    $theForm.one('focus', 'input, select, textarea, input[type="checkbox"], input[type="radio"]', () => {
                        $theForm.trigger('fluentform_first_interaction');
                    });

                    $theForm.on('fluentform_first_interaction', function () {
                        mayBeRenderCaptchas();
                    });

                    $theForm.on('ff_to_next_page ff_to_prev_page', function (e) {
                        mayBeRenderCaptchas();
                    });

                    mayBeRenderCaptchas();
                };

                let mayBeRenderCaptchas = function () {
                    // reCAPTCHA
                    if ($theForm.find('.ff-el-recaptcha.g-recaptcha').length && window.grecaptcha && typeof window.grecaptcha.ready === 'function') {
                        window.grecaptcha.ready(function () {
                            $theForm.find('.ff-el-recaptcha.g-recaptcha').each(function () {
                                renderCaptcha('g-recaptcha', $(this), grecaptcha.render);
                            });
                        });
                    }

                    // Turnstile
                    if ($theForm.find('.ff-el-turnstile.cf-turnstile').length) {
                        invokeTurnstile(function () {
                            $theForm.find('.ff-el-turnstile.cf-turnstile').each(function () {
                                renderCaptcha('cf-turnstile', $(this), turnstile.render);
                            });
                        });
                    }

                    // hCaptcha
                    if ($theForm.find('.ff-el-hcaptcha.h-captcha').length && window.hcaptcha) {
                        $theForm.find('.ff-el-hcaptcha.h-captcha').each(function () {
                            renderCaptcha('h-captcha', $(this), hcaptcha.render);
                        });
                    }
                }

                let renderCaptcha = function (type, $el, renderFunction) {
                    var siteKey = $el.data('sitekey');
                    var id = $el.attr('id');
                    var widgetIdAttr = `data-${type}_widget_id`;

                    try {
                        let widgetId = $el.attr(widgetIdAttr);

                        if (type === 'g-recaptcha' || type === 'h-captcha') {
                            if (widgetId && $el.find('iframe').length > 0) {
                                return; // Already rendered properly
                            }
                        }
                        else if (type === 'cf-turnstile') {
                            let $responseInput = $el.find('input[name="cf-turnstile-response"]');

                            // An empty response is normal while the challenge is pending.
                            if (widgetId && ($responseInput.length || $el.find('iframe').length)) {
                                return;
                            }

                            if (widgetId && window.turnstile) {
                                turnstile.remove(widgetId);
                            }
                        }

                        // rendering captcha code
                        let container = id;
                        let options = {
                            'sitekey': siteKey
                        };

                        // Special case for Turnstile
                        if (type === 'cf-turnstile') {
                            container = '#' + id;
                        }

                        // Render the captcha
                        widgetId = renderFunction(container, options);
                        $el.attr(widgetIdAttr, widgetId);
                    } catch (error) {
                        console.error(`Error rendering ${type}:`, error);
                    }
                }

                let resetCaptcha = function (type, $el, resetFunction) {
                    var widgetIdAttr = `data-${type}_widget_id`;
                    var existingWidgetId = $el.attr(widgetIdAttr);
                    if (existingWidgetId) {
                        try {
                            resetFunction(existingWidgetId);
                            return true;
                        } catch (error) {
                            console.error(`Error resetting ${type}:`, error);
                            $el.removeAttr(widgetIdAttr).removeData(`${type}-rendered`);
                        }
                    }
                    return false;
                }

                var addGlobalValidator = function (key, callback) {
                    globalValidators[key] = callback;
                }

                var addHiddenData = function (items) {
                    jQuery.each(items, (itemName, itemValue) => {
                        if (itemValue) {
                            const $itemDom = $theForm.find('input[name=' + itemName + ']');
                            if ($itemDom.length) {
                                $itemDom.attr('value', itemValue);
                            } else {
                                $('<input>').attr({
                                    type: 'hidden',
                                    name: itemName,
                                    value: itemValue
                                }).appendTo($theForm);
                            }
                        }
                    });
                }

                var appInstance = {
                    initFormHandlers,
                    registerFormSubmissionHandler,
                    maybeInlineForm,
                    reinitExtras,
                    initTriggers,
                    validate,
                    showErrorMessages,
                    scrollToFirstError,
                    settings: form,
                    formSelector: formSelector,
                    sendData,
                    addGlobalValidator,
                    config: form,
                    showFormSubmissionProgress,
                    addFieldValidationRule,
                    removeFieldValidationRule,
                    hideFormSubmissionProgress
                }

                fluentFormAppStore[formInstanceSelector] = appInstance;

                return appInstance;
            })(validationFactory);
        };

        const fluentFormCommonActions = {

            init: function () {
                setTimeout(() => {
                    this.initMultiSelect();
                }, 100);
                this.initMask();
                this.initNumericFormat();
                this.initCheckableActive();
                this.maybeInitSpamTokenProtection();
                this.maybeHandleCleanTalkSubmitTime();
                this.initOtherOptionHandlers();
            },

            maybeInitSpamTokenProtection: function () {
                const formContainers = jQuery('form.frm-fluent-form');

                formContainers.each((index, formElement) => {
                    const formContainer = jQuery(formElement);
                    const spamProtectionField = formContainer.find('.fluent-form-token-field');

                    // Skip if no protection field or already processing/processed
                    if (spamProtectionField.length === 0 ||
                        formContainer.hasClass('ff_tokenizing') ||
                        formContainer.hasClass('ff_tokenized')) {
                        return;
                    }

                    // Helper function to generate token
                    const generateTokenIfNeeded = () => {
                        if (!formContainer.hasClass('ff_tokenized') && !formContainer.hasClass('ff_tokenizing')) {
                            formContainer.addClass('ff_tokenizing');
                            this.generateAndSetToken(formContainer, spamProtectionField);
                        }
                    };

                    // Maybe generate token on step form step change
                    formContainer.one('ff_to_next_page ff_to_prev_page', function (e) {
                        generateTokenIfNeeded();
                    });

                    // Generate token on first user interaction with form
                    formContainer.on('fluentform_first_interaction', function () {
                        generateTokenIfNeeded();
                    });
                });
            },

            generateAndSetToken: function (formContainer, spamProtectionField, retry = true) {
                const form_id = formContainer.data('form_id');
                const ajaxRequestUrl = fluentFormVars.ajaxUrl + '?t=' + Date.now();
                const _this = this;
                jQuery.post(ajaxRequestUrl, {
                    action: 'fluentform_generate_protection_token',
                    form_id: form_id,
                    nonce: fluentFormVars?.token_nonce
                })
                    .done(function (response) {
                        if (response.success && response.data.token) {
                            spamProtectionField.val(response.data.token);
                            formContainer.addClass('ff_tokenized');
                        } else {
                            spamProtectionField.val(null);
                            console.error('Token generation failed for form ID:', form_id);
                        }
                    })
                    .fail(function (xhr, status, error) {
                        console.error('Error generating token for form ID:', form_id, error);
                        // Retry
                        if (retry) {
                            setTimeout(() => {
                                _this.generateAndSetToken(formContainer, spamProtectionField, false);
                            }, 1000);
                        }
                    })
                    .always(function () {
                        formContainer.removeClass('ff_tokenizing');
                    });
            },

            maybeHandleCleanTalkSubmitTime: function () {
                if (!!window.fluentFormVars?.has_cleantalk) {
                    const formContainers = jQuery('form.frm-fluent-form');

                    formContainers.each((index, formElement) => {
                        const formContainer = jQuery(formElement);
                        const formLoadTimeField = formContainer.find('.ff_ct_form_load_time');
                        if (formLoadTimeField.length) {
                            formLoadTimeField.val(Math.floor(Date.now() / 1000)); // Set timestamp in seconds
                        }
                    });
                }
            },

            // Handle "Other" option for checkboxes and radio fields
            initOtherOptionHandlers: function () {
                // Restored browser state (bfcache, back-navigation) re-checks
                // inputs without firing `change`, so the server-rendered hidden
                // wrapper would stay hidden while its input is mandatory.
                jQuery(".ff-other-option input:checked").each(function () {
                    var $checkable = jQuery(this);
                    var $wrapper = $checkable.closest(".ff-el-input--content").find(".ff-other-input-wrapper");
                    if (!$wrapper.length) {
                        $wrapper = $checkable.closest("label").next(".ff-other-input-wrapper");
                    }
                    if ($wrapper.length) {
                        $wrapper.show();
                        ffOtherOptionGuard.setAriaRequired($wrapper.find(".ff-el-form-control"), true);
                    }
                });

                // Correcting the value clears the invalid state immediately.
                jQuery(document).on("input", ".ff-other-input-wrapper .ff-el-form-control", function () {
                    if (jQuery(this).val().trim() !== "") {
                        ffOtherOptionGuard.clearAriaInvalid(jQuery(this));
                    }
                });

                // Handle checkbox "Other" option - show/hide text input
                jQuery(document).on("change", ".ff-other-option input[type=\"checkbox\"]", function () {
                    let $checkbox = jQuery(this);
                    let $wrapper = $checkbox.closest(".ff-el-input--content").find(".ff-other-input-wrapper");
                    if (!$wrapper.length) {
                        return;
                    }

                    let $otherInput = $wrapper.find(".ff-el-form-control");
                    ffOtherOptionGuard.setAriaRequired($otherInput, $checkbox.is(":checked"));

                    if ($checkbox.is(":checked")) {
                        $wrapper.show();
                        // Only focus if input is empty to avoid blur conflicts
                        let $input = $otherInput;
                        if ($input.val().trim() === "") {
                            setTimeout(function () {
                                $input.focus();
                            }, 50);
                        }
                    } else {
                        $wrapper.hide();
                        $wrapper.find(".ff-el-form-control").val("");
                    }
                });

                // Handle radio "Other" option - show/hide text input
                jQuery(document).on("change", ".ff-other-option input[type=\"radio\"]", function () {
                    let $radio = jQuery(this);
                    let $fieldContainer = $radio.closest(".ff-el-input--content");
                    let $wrapper = $fieldContainer.find(".ff-other-input-wrapper");
                    if (!$wrapper.length) {
                        $wrapper = $radio.closest("label").next(".ff-other-input-wrapper");
                    }

                    if ($radio.is(":checked")) {
                        // Hide all other input wrappers in this field
                        $fieldContainer.find(".ff-other-input-wrapper").hide();
                        // Show this one
                        if ($wrapper.length) {
                            $wrapper.show();
                            ffOtherOptionGuard.setAriaRequired($wrapper.find(".ff-el-form-control"), true);
                            $wrapper.find(".ff-el-form-control").focus();
                        }
                    }
                });
                // Hide "Other" text input when selecting non-Other radio option
                jQuery(document).on("change", ".ff-el-input--content input[type=\"radio\"]", function () {
                    let $radio = jQuery(this);
                    if ($radio.closest(".ff-other-option").length) {
                        return;
                    }
                    let $fieldContainer = $radio.closest(".ff-el-input--content");
                    $fieldContainer.find(".ff-other-input-wrapper").hide();
                    ffOtherOptionGuard.setAriaRequired($fieldContainer.find(".ff-other-input-wrapper .ff-el-form-control"), false);
                    $fieldContainer.find(".ff-other-input-wrapper .ff-el-form-control").val("");
                });
            },

            /**
             * Init choice2
             *
             * @return void
             */
            initMultiSelect: function () {
                // Loads if function exists.
                if (!$.isFunction(window.Choices)) {
                    return;
                }

                if (!$('.ff_has_multi_select').length) {
                    return;
                }

                $('.ff_has_multi_select').each(function (idx, el) {

                    const choiceArgs = {
                        removeItemButton: true,
                        silent: true,
                        shouldSort: false,
                        searchEnabled: true,
                        searchResultLimit: 50,
                        searchFloor: 1,
                        searchChoices: true,
                        fuseOptions: {
                            threshold: 0.1,
                            distance: 200,
                            ignoreLocation: true,
                            tokenize: true,
                            matchAllTokens: false,
                        }
                    };


                    const args = { ...choiceArgs, ...window.fluentFormVars.choice_js_vars };

                    const maxSelection = $(el).attr('data-max_selected_options');
                    if (parseInt(maxSelection)) {
                        args.maxItemCount = parseInt(maxSelection);

                        // Choices refuses the pick before validation runs, so its
                        // notice is the only wording the visitor sees. The server
                        // ships this attribute only when the site owner wrote a
                        // message of their own; otherwise Choices' string wins,
                        // because it is translated and carries the count.
                        const configuredMessage = $(el).attr('data-max_selection_message');

                        args.maxItemText = function (maxItemCount) {
                            let message;

                            if (configuredMessage) {
                                message = configuredMessage;
                            } else if (maxItemCount === 1) {
                                message = window.fluentFormVars.choice_js_vars.maxItemTextSingular;
                            } else {
                                message = window.fluentFormVars.choice_js_vars.maxItemTextPlural;
                            }

                            return String(message).replace('%%maxItemCount%%', maxItemCount);
                        }
                    }

                    args.callbackOnCreateTemplates = function () {
                        var self = this,
                            $element = $(self.passedElement.element);
                        return {
                            // Change default template for option.
                            option: function (item) {
                                var opt = Choices.defaults.templates.option.call(this, item);
                                if (item.customProperties) {
                                    opt.dataset.calc_value = item.customProperties;
                                }
                                return opt;
                            },
                        };
                    };


                    // Save choicesjs instance for future access.
                    $(el).data('choicesjs', new Choices(el, args));
                });
            },

            /**
             * Init jQuery mask plugin
             *
             * @return void
             */
            initMask: function () {

                if (jQuery.fn.mask == undefined) {
                    return;
                }

                const globalOptions = {
                    clearIfNotMatch: window.fluentFormVars.input_mask_vars.clearIfNotMatch,
                    translation: {
                        '*': { pattern: /[0-9a-zA-Z]/ },
                        '0': { pattern: /\d/ },
                        '9': { pattern: /\d/, optional: true },
                        '#': { pattern: /\d/, recursive: true },
                        'A': { pattern: /[a-zA-Z0-9]/ },
                        'S': { pattern: /[a-zA-Z]/ }
                    },
                };

                jQuery('input[data-mask]').each(function (key, el) {
                    var el = jQuery(el), mask = el.attr('data-mask');

                    let options = globalOptions;
                    if (el.attr('data-mask-reverse')) {
                        options.reverse = true;
                    }
                    if (el.attr('data-clear-if-not-match')) {
                        options.clearIfNotMatch = true;
                    }

                    if (mask) {
                        el.mask(mask, options);
                    }
                })
            },

            initCheckableActive: function () {
                $(document).on('change', '.ff-el-form-check input[type=radio]', function () {
                    if ($(this).is(':checked')) {
                        $(this).closest('.ff-el-input--content').find('.ff-el-form-check').removeClass('ff_item_selected');
                        $(this).closest('.ff-el-form-check').addClass('ff_item_selected');
                    }
                });
                $(document).on('change', '.ff-el-form-check input[type=checkbox]', function () {
                    if ($(this).is(':checked')) {
                        $(this).closest('.ff-el-form-check').addClass('ff_item_selected');
                    } else {
                        $(this).closest('.ff-el-form-check').removeClass('ff_item_selected');
                    }
                });
            },

            initNumericFormat: function () {
                var numericFields = $('form.frm-fluent-form .ff_numeric');
                $.each(numericFields, (index, field) => {
                    let $field = $(field);
                    let formatConfig = JSON.parse($field.attr('data-formatter'));

                    if ($field.val()) {
                        $field.val(window.ff_helper.formatCurrency($field, $field.val()));
                    }

                    $field.on('blur change', function () {
                        let value = currency($(this).val(), formatConfig).format();
                        $(this).val(value);
                    });
                });
            }
        };

        /**
         * Validation factory
         * @return Validator Object
         */
        var validationFactory = function () {
            /**
             * Validator
             */
            return new function () {

                /**
                 * Store validation errors
                 * @type {Object}
                 */
                this.errors = {};

                var otherOptionRequiredMessage = function (el, fieldRules) {
                    var fieldMessage = fieldRules && fieldRules.required && fieldRules.required.message;

                    return ffOtherOptionGuard.message(el) ||
                        fieldMessage ||
                        'This field is required';
                };

                /**
                 * Validate all given elements using given rules
                 * @param  {jQuery elements} elements
                 * @param  {object} rules
                 * @return void
                 * @throws Error
                 */
                this.validate = function (elements, rules) {
                    var self = this, isValid = true, el, elName;
                    elements.each(function (index, element) {
                        el = $(element);
                        elName = el.prop('name').replace('[]', '');

                        if (el.data('type') === 'repeater_item' || el.data('type') === 'repeater_container') {
                            elName = el.attr('data-name');
                            rules[elName] = rules[el.data('error_index')];
                        }

                        if (rules[elName]) {
                            $.each(rules[elName], function (ruleName, rule) {
                                if (ruleName in self) {
                                    if (!self[ruleName](el, rule)) {
                                        isValid = false;
                                        if (!(elName in self.errors)) {
                                            self.errors[elName] = {};
                                        }
                                        self.errors[elName][ruleName] = rule.message;
                                    }
                                } else {
                                    // throw new Error('Method [' + ruleName + '] doesn\'t exist in Validator.');
                                }
                            });
                        }

                        // Outside the rules loop on purpose: an optional field
                        // has no active `required` rule to hang this off.
                        if (ffOtherOptionGuard.check(el)) {
                            isValid = false;
                            if (!(elName in self.errors)) {
                                self.errors[elName] = {};
                            }
                            self.errors[elName].required = otherOptionRequiredMessage(el, rules[elName]);
                        }
                    });


                    !isValid && this.throwValidationException();
                };

                /**
                 * Throw the validation exception
                 * @return void
                 * @throws ffValidationError
                 */
                this.throwValidationException = function () {
                    var error = new ffValidationError('Validation Error!');
                    error.messages = this.errors;
                    throw error;
                };

                /**
                 * Declare handlers for available validation rules
                 */

                /**
                 * Handle required rule
                 * @param  jQuery Elelemnt el
                 * @return bool
                 */
                this.required = function (el, rule) {
                    if (!rule.value) return true;
                    var type = el.prop('type');
                    if (type == 'checkbox' || type == 'radio') {
                        if (el.parents('.ff-el-group').attr('data-name')) {
                            if (!rule.per_row) {
                                return el.parents('.ff-el-group').find('input:checked').length;
                            }
                        }
                        // No document-wide fallback: every validated element comes from
                        // $theForm.find(), so this always resolves. If it ever did not,
                        // an empty scope reports the field as required — failing closed
                        // beats silently restoring the cross-form leak.
                        const $scope = el.closest('form');
                        // Empty "Other" is handled by ffOtherOptionGuard in validate().
                        return $scope.find('[name="' + el.prop('name') + '"]:checked').length;
                    } else if (type.startsWith('select')) {
                        var selected = el.find(':selected');
                        return !!(selected.length && selected.val().length);
                    } else if (type == 'file') {
                        return el.closest('div')
                            .find('.ff-uploaded-list')
                            .find('.ff-upload-preview[data-src]')
                            .length;
                    } else {
                        //solution for range slider required
                        if (el.attr('is-changed') == 'false') {
                            return '';
                        }
                        return String($.trim(el.val())).length;
                    }
                };

                /**
                 * How many options are picked in this field. A checkbox group is
                 * many inputs sharing one name, so the count comes from the whole
                 * group rather than the element the rule is running against.
                 *
                 * @param  jQuery Element el
                 * @return int
                 */
                this.countSelections = function (el) {
                    var type = el.prop('type');

                    // Distinct values, matching what the server counts. An option
                    // list with a repeated value would otherwise read as two
                    // answers here and one there, so the visitor would see a clean
                    // form and be refused on submit for a rule nothing showed them.
                    var distinct = function ($set) {
                        var seen = {};

                        $set.each(function () {
                            var value = String($(this).val());

                            if (value.length) {
                                seen[value] = true;
                            }
                        });

                        return Object.keys(seen).length;
                    };

                    if (type == 'checkbox') {
                        return distinct(
                            el.closest('form').find('[name="' + el.prop('name') + '"]:checked')
                        );
                    }

                    if (type && type.startsWith('select')) {
                        return distinct(el.find(':selected'));
                    }

                    return String($.trim(el.val())).length ? 1 : 0;
                };

                /**
                 * Handle min_selection rule (fewest options that may be picked)
                 *
                 * Picking nothing is left alone — an unanswered optional field is
                 * not "too few", and `required` is the rule that should speak.
                 *
                 * @param  jQuery Element el
                 * @return bool
                 */
                this.min_selection = function (el, rule) {
                    if (!rule.value) return true;

                    var selected = this.countSelections(el);

                    if (!selected) return true;

                    return selected >= Number(rule.value);
                };

                /**
                 * Handle max_selection rule (most options that may be picked)
                 * @param  jQuery Element el
                 * @return bool
                 */
                this.max_selection = function (el, rule) {
                    if (!rule.value) return true;

                    return this.countSelections(el) <= Number(rule.value);
                };

                /**
                 * Handle url rule (check valid url)
                 * @param  jQuery Elelemnt el
                 * @return bool
                 */
                this.url = function (el, rule) {
                    var val = el.val();

                    if (!rule.value || !val.length) return true;

                    var urlregex = /^(ftp|http|https):\/\/[^ "]+$/;

                    return urlregex.test(val);
                };

                /**
                 * Handle email rule (check valid email)
                 * @param  jQuery Elelemnt el
                 * @return bool
                 */
                this.email = function validateEmail(el, rule) {
                    var val = el.val();

                    if (!rule.value || !val.length) return true;

                    var re = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;

                    return re.test(val.toLowerCase());
                };

                /**
                 * Handle numeric rule (check valid number)
                 * @param  jQuery Elelemnt el
                 * @return bool
                 */
                this.numeric = function (el, rule) {
                    var val = window.ff_helper.numericVal(el);
                    val = val.toString();

                    if (!rule.value || !val) {
                        return true;
                    }

                    return $.isNumeric(val);
                };

                /**
                 * Handle minimum value rule (check valid number in min range)
                 * @param  jQuery Elelemnt el
                 * @return bool
                 */
                this.min = function (el, rule) {
                    if (!el.val()) {
                        return true;
                    }
                    var val = window.ff_helper.numericVal(el);
                    val = val.toString();
                    if (!rule.value || !val.length) {
                        return true;
                    }

                    if (this.numeric(el, rule)) {
                        return Number(val) >= Number(rule.value);
                    }
                };

                /**
                 * Handle maximum value rule (check valid number in max range)
                 * @param  jQuery Elelemnt el
                 * @return bool
                 */
                this.max = function (el, rule) {
                    if (!el.val()) {
                        return true;
                    }
                    var val = window.ff_helper.numericVal(el);
                    val = val.toString();

                    if (!rule.value || !val.length) {
                        return true;
                    }

                    if (this.numeric(el, rule)) {
                        return Number(val) <= Number(rule.value);
                    }
                };

                /**
                 * Validates if number of digits matches
                 * @param  jQuery Elelemnt el
                 * @return bool
                 */
                this.digits = function (el, rule) {
                    if (!el.val()) {
                        return true;
                    }
                    var val = window.ff_helper.numericVal(el);
                    val = val.toString();

                    if (!rule.value || !val.length) {
                        return true;
                    }

                    return this.numeric(el, rule) && val.length == rule.value;
                };

                this.max_file_size = function () {
                    return true;
                };

                this.max_file_count = function () {
                    return true;
                };

                this.allowed_file_types = function () {
                    return true;
                };

                this.allowed_image_types = function () {
                    return true;
                };

                /**
                 * Validates for force failed
                 *
                 * @return true
                 */
                this.force_failed = function () {
                    return false;
                };

                /**
                 * Handle valid_phone_number rule (check valid phone)
                 * @param  jQuery Elelemnt el
                 * @return bool
                 */
                this.valid_phone_number = function (el, rule) {
                    var val = el.val();
                    if (!val) {
                        return true;
                    }

                    if (!el || !el[0]) {
                        return;
                    }

                    let iti;
                    if (typeof window.intlTelInputGlobals !== 'undefined') {
                        iti = window.intlTelInputGlobals.getInstance(el[0]);
                    } else {
                        iti = el.data('iti');
                    }

                    if (!iti) {
                        return true;
                    }

                    if (el.hasClass('ff_el_with_extended_validation')) {
                        let isValid;
                        if ('yes' === el.data('strict_validation') && typeof iti.isValidNumberPrecise === 'function') {
                            isValid = iti.isValidNumberPrecise();
                        } else {
                            isValid = iti.isValidNumber();
                        }
                        if (isValid) {
                            el.val(iti.getNumber());
                            return true;
                        } else {
                            return false;
                        }
                    } else {
                        let selectedCountry = iti.getSelectedCountryData();
                        let inputNumber = el.val();
                        if (!el.attr('data-original_val') && inputNumber) {
                            if (selectedCountry && selectedCountry.dialCode) {
                                el.val('+' + selectedCountry.dialCode + inputNumber);
                                el.attr('data-original_val', inputNumber);
                            }
                        }
                    }

                    return true;
                }
            }();
        };

        var $allForms = $('form.frm-fluent-form');

        function initSingleForm($theForm) {
            var formInstance = fluentFormApp($theForm);
            if (formInstance) {
                formInstance.initFormHandlers();
                formInstance.initTriggers();
            } else {
                // If form instance is not loaded yet. We are looping into it
                var counter = 0;
                var i = setInterval(function () {
                    formInstance = fluentFormApp($theForm);
                    if (formInstance) {
                        clearInterval(i);
                        formInstance.initFormHandlers();
                        formInstance.initTriggers();
                    }
                    counter++;
                    if (counter > 10) {
                        clearInterval(i);
                        console.log('Form could not be loaded');
                    }
                }, 1000);
            }
        }

        $.each($allForms, function (formIndex, formItem) {
            /**
             * Current form
             * @type jQuery object
             */
            initSingleForm($(formItem));
        });

        $(document).on('ff_reinit', function (e, formItem) {
            var $theForm = $(formItem);

            const formInstance = fluentFormApp($theForm);
            if (!formInstance) {
                return false;
            }
            formInstance.reinitExtras();

            initSingleForm($theForm);
            fluentFormCommonActions.init();
            $theForm.attr('data-ff_reinit', 'yes');
        });

        fluentFormCommonActions.init();

        // Choices.js dropdown handling
        function initChoicesDropdownHandling() {
            // Only target elements that actually have Choices.js
            $('.ff_has_multi_select').each(function () {
                const choicesInstance = $(this).data('choicesjs');
                if (!choicesInstance || !choicesInstance.passedElement) return;

                // Use Choices.js built-in events instead of global listeners
                choicesInstance.passedElement.element.addEventListener('showDropdown', function () {
                    const choicesContainer = this.closest('.choices');
                    if (!choicesContainer) return;

                    const dropdown = choicesContainer.querySelector('.choices__list--dropdown');
                    if (!dropdown) return;

                    // Apply dropdown styles
                    dropdown.style.maxHeight = '300px';
                    dropdown.style.overflowY = 'auto';

                    // Find and style the scrollable list
                    const scrollableList =
                        dropdown.querySelector('.choices__list[role="listbox"]') ||
                        dropdown.querySelector('.choices__list:not(.choices__list--dropdown)');
                    if (scrollableList) {
                        scrollableList.style.maxHeight = '280px';
                        scrollableList.style.overflowY = 'auto';
                        scrollableList.style.webkitOverflowScrolling = 'touch';
                        scrollableList.style.touchAction = 'pan-y';
                    }
                }, { passive: true });

                const choicesContainer = choicesInstance.passedElement.element.closest('.choices');
                if (choicesContainer) {
                    choicesContainer.addEventListener('focus', function(e) {
                        if (!choicesContainer.classList.contains('is-open')) {
                            choicesInstance.showDropdown();
                        }
                    }, true);

                    choicesContainer.addEventListener('keydown', function(e) {
                        if (e.key === 'Tab' && choicesContainer.classList.contains('is-open')) {
                            choicesInstance.hideDropdown();
                        }
                    });
                }
            });
        }

        // Initialize with proper timing
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', function () {
                setTimeout(initChoicesDropdownHandling, 100);
            });
        } else {
            setTimeout(initChoicesDropdownHandling, 100);
        }
    })(window.fluentFormVars, jQuery);

    jQuery('.fluentform').on('submit', '.ff-form-loading', function (e) {
        e.preventDefault();
        jQuery(this).parent().find('.ff_msg_temp').remove();
        jQuery('<div/>', {
            'class': 'error text-danger ff_msg_temp'
        })
            .html(sanitizeHtml(window.fluentform_submission_messages_global?.javascript_handler_failed || 'Javascript handler could not be loaded. Form submission has been failed. Reload the page and try again'))
            .insertAfter(jQuery(this));
    });
});
