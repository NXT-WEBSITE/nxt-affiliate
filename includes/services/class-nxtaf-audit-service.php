<?php
/**
 * Lightweight audit event dispatcher.
 *
 * @package NXT_Affiliate
 */

if (! defined('ABSPATH') ) {
    exit;
}

/**
 * Class NXTAF_Audit_Service
 */
class NXTAF_Audit_Service
{


    /**
     * Trigger a submitted event.
     *
     * @param  array $application Application data.
     * @param  array $context     Event context.
     * @return void
     */
    public function application_submitted( $application, $context = array() )
    {
        $this->dispatch('application_submitted', $application, $context);
    }

    /**
     * Trigger an approved event.
     *
     * @param  array $application Application data.
     * @param  array $context     Event context.
     * @return void
     */
    public function application_approved( $application, $context = array() )
    {
        $this->dispatch('application_approved', $application, $context);
    }

    /**
     * Trigger a rejected event.
     *
     * @param  array $application Application data.
     * @param  array $context     Event context.
     * @return void
     */
    public function application_rejected( $application, $context = array() )
    {
        $this->dispatch('application_rejected', $application, $context);
    }

    /**
     * Trigger a blocked event.
     *
     * @param  array $application Application data.
     * @param  array $context     Event context.
     * @return void
     */
    public function application_blocked( $application, $context = array() )
    {
        $this->dispatch('application_blocked', $application, $context);
    }

    /**
     * Trigger a pending-info event.
     *
     * @param  array $application Application data.
     * @param  array $context     Event context.
     * @return void
     */
    public function application_info_requested( $application, $context = array() )
    {
        $this->dispatch('application_info_requested', $application, $context);
    }

    /**
     * Trigger a note-updated event.
     *
     * @param  array $application Application data.
     * @param  array $context     Event context.
     * @return void
     */
    public function application_note_updated( $application, $context = array() )
    {
        $this->dispatch('application_note_updated', $application, $context);
    }

    /**
     * Dispatch audit hooks.
     *
     * @param  string $event       Event key.
     * @param  array  $application Application data.
     * @param  array  $context     Event context.
     * @return void
     */
    protected function dispatch( $event, $application, $context = array() )
    {
        do_action('nxtaf_audit_event', $event, $application, $context);
        do_action('nxtaf_' . $event, $application, $context);
    }
}
