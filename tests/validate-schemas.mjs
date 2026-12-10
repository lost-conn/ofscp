import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

import Ajv from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const repoRoot = process.cwd();

function repoPath(p) {
  return path.join(repoRoot, p);
}

// Minimal local resolver for our repo-relative $refs (e.g. "./defs/common.json#/$defs/uri")
async function loadJson(relPath) {
  const txt = await fs.readFile(repoPath(relPath), 'utf8');
  return JSON.parse(txt);
}

const ajv = new Ajv({
  strict: false,
  allErrors: true,
  loadSchema: async (uri) => {
    // Ajv calls this with the $ref string.
    // We only support repo-relative refs used in these schemas.
    const clean = uri.split('#')[0];
    if (clean.startsWith('./')) {
      const target = clean.replace(/^\.\//, 'schemas/v0.1/');
      return loadJson(target);
    }
    if (clean.includes('/schemas/v0.1/')) {
      // handle absolute IDs if user replaced example.invalid
      const idx = clean.indexOf('/schemas/v0.1/');
      const target = 'schemas/v0.1/' + clean.slice(idx + '/schemas/v0.1/'.length);
      return loadJson(target);
    }
    throw new Error(`Unsupported $ref for test runner: ${uri}`);
  }
});

addFormats(ajv);

async function preloadDefs() {
  for (const defPath of [
    'schemas/v0.1/defs/common.json',
    'schemas/v0.1/defs/objects.json',
    'schemas/v0.1/defs/identity.json',
    'schemas/v0.1/defs/privacy.json',
    'schemas/v0.1/defs/messaging.json',
    'schemas/v0.1/defs/calls.json',
    'schemas/v0.1/defs/groups.json'
  ]) {
    ajv.addSchema(await loadJson(defPath));
  }
}

async function main() {
  await preloadDefs();

  const cases = [
    ['tests/provider-discovery.sample.json', 'schemas/v0.1/provider-discovery.json'],
    // §3.1: a non-https `icon` is ignored, not a reason to reject the document.
    ['tests/provider-discovery.http-icon.sample.json', 'schemas/v0.1/provider-discovery.json'],
    ['tests/user-profile.sample.json', 'schemas/v0.1/user-profile.json'],
    ['tests/presence.sample.json', 'schemas/v0.1/presence.json'],
    ['tests/presence-update-request.sample.json', 'schemas/v0.1/presence-update-request.json'],
    ['tests/privacy-settings.sample.json', 'schemas/v0.1/privacy-settings.json'],
    ['tests/privacy-settings-update-request.sample.json', 'schemas/v0.1/privacy-settings-update-request.json'],
    ['tests/group.sample.json', 'schemas/v0.1/group.json'],
    ['tests/group-membership.sample.json', 'schemas/v0.1/group.json'],
    ['tests/channel.sample.json', 'schemas/v0.1/channel.json'],
    ['tests/channel-list.sample.json', 'schemas/v0.1/channel-list.json'],
    ['tests/reaction-put-request.sample.json', 'schemas/v0.1/reaction-put-request.json'],
    ['tests/reaction-put-request.empty.sample.json', 'schemas/v0.1/reaction-put-request.json'],
    ['tests/group-create-request.sample.json', 'schemas/v0.1/group-create-request.json'],
    ['tests/group-update-request.sample.json', 'schemas/v0.1/group-update-request.json'],
    // §5.5: `"avatar": null` removes a group's avatar.
    ['tests/group-update-request.null-avatar.sample.json', 'schemas/v0.1/group-update-request.json'],
    ['tests/channel-create-request.sample.json', 'schemas/v0.1/channel-create-request.json'],
    ['tests/channel-update-request.sample.json', 'schemas/v0.1/channel-update-request.json'],
    // §5.5: the schema accepts null for any channel; a text channel's 400 is the provider's check.
    ['tests/channel-update-request.null-call-limit.sample.json', 'schemas/v0.1/channel-update-request.json'],
    ['tests/invite.sample.json', 'schemas/v0.1/invite.json'],
    ['tests/invites-page.sample.json', 'schemas/v0.1/invites-page.json'],
    ['tests/invite-create-request.sample.json', 'schemas/v0.1/invite-create-request.json'],
    ['tests/guest-create-request.sample.json', 'schemas/v0.1/guest-create-request.json'],
    ['tests/member.sample.json', 'schemas/v0.1/member.json'],
    ['tests/join-request.sample.json', 'schemas/v0.1/join-request.json'],
    ['tests/join-requests-page.sample.json', 'schemas/v0.1/join-requests-page.json'],
    ['tests/join-create-request.sample.json', 'schemas/v0.1/join-create-request.json'],
    ['tests/join-create-request.empty.sample.json', 'schemas/v0.1/join-create-request.json'],
    ['tests/message.sample.json', 'schemas/v0.1/message.json'],
    ['tests/message-article.sample.json', 'schemas/v0.1/message.json'],
    ['tests/message-create-request.sample.json', 'schemas/v0.1/message-create-request.json'],
    ['tests/message-update-request.sample.json', 'schemas/v0.1/message-update-request.json'],
    ['tests/message-update-article-request.sample.json', 'schemas/v0.1/message-update-request.json'],
    ['tests/attachment.sample.json', 'schemas/v0.1/attachment.json'],
    ['tests/attachment-video.sample.json', 'schemas/v0.1/attachment.json'],
    ['tests/reaction.sample.json', 'schemas/v0.1/reaction.json'],
    ['tests/messages-page.sample.json', 'schemas/v0.1/messages-page.json'],
    ['tests/problem-details.sample.json', 'schemas/v0.1/problem-details.json'],

    // Contacts (§6.7)
    ['tests/contact.sample.json', 'schemas/v0.1/contact.json'],
    ['tests/contact-create-request.sample.json', 'schemas/v0.1/contact-create-request.json'],
    ['tests/contacts-response.sample.json', 'schemas/v0.1/contacts-response.json'],
    ['tests/contact-event.sample.json', 'schemas/v0.1/contact-event.json'],
    ['tests/contact-event-accept.sample.json', 'schemas/v0.1/contact-event.json'],
    ['tests/contact-event-remove.sample.json', 'schemas/v0.1/contact-event.json'],

    // Blocking (§6.8) and DM consent (§6.9)
    ['tests/block.sample.json', 'schemas/v0.1/block.json'],
    ['tests/blocks-response.sample.json', 'schemas/v0.1/blocks-response.json'],
    ['tests/dm-settings.sample.json', 'schemas/v0.1/dm-settings.json'],
    ['tests/dm-settings-update-request.sample.json', 'schemas/v0.1/dm-settings-update-request.json'],
    ['tests/dm-conversation-request.sample.json', 'schemas/v0.1/dm-conversation.json'],

    // Direct messages (§7.4)
    ['tests/dm-conversation.sample.json', 'schemas/v0.1/dm-conversation.json'],
    ['tests/dm-conversations-response.sample.json', 'schemas/v0.1/dm-conversations-response.json'],
    ['tests/dm-message-create-request.sample.json', 'schemas/v0.1/dm-message-create-request.json'],
    ['tests/ws-dm-message.sample.json', 'schemas/v0.1/ws/dm-message.json'],
    ['tests/ws-dm-reaction.sample.json', 'schemas/v0.1/ws/dm-reaction.json'],
    ['tests/ws-dm-reaction-removed.sample.json', 'schemas/v0.1/ws/dm-reaction.json'],
    ['tests/ws-dm-typing.sample.json', 'schemas/v0.1/ws/dm-typing.json'],

    // Follows & home feed (§7.6)
    ['tests/follow.sample.json', 'schemas/v0.1/follow.json'],
    ['tests/follow-create-request.sample.json', 'schemas/v0.1/follow-create-request.json'],
    ['tests/follows-response.sample.json', 'schemas/v0.1/follows-response.json'],

    // Group list & membership pointers (§5.7)
    ['tests/group-pointer.sample.json', 'schemas/v0.1/group-pointer.json'],
    ['tests/group-pointer-request.sample.json', 'schemas/v0.1/group-pointer-request.json'],
    ['tests/group-pointers-response.sample.json', 'schemas/v0.1/group-pointers-response.json'],
    ['tests/ws-groups-updated.sample.json', 'schemas/v0.1/ws/groups-updated.json'],

    // Cross-provider discovery (§8.6, §11.2)
    ['tests/providers-response.sample.json', 'schemas/v0.1/providers-response.json'],
    ['tests/discover-response.sample.json', 'schemas/v0.1/discover-response.json'],
    ['tests/tiers-response.sample.json', 'schemas/v0.1/tiers-response.json'],
    [
      'tests/notifications-webhook-registration.sample.json',
      'schemas/v0.1/notifications-webhook-registration.json'
    ],
    ['tests/notifications-delivery.sample.json', 'schemas/v0.1/notifications-delivery.json'],
    // §9 Real-time calls
    ['tests/channel-call.sample.json', 'schemas/v0.1/channel.json'],
    ['tests/channel-call-inactive.sample.json', 'schemas/v0.1/channel.json'],
    ['tests/notification-missed-call.sample.json', 'schemas/v0.1/notification.json'],
    ['tests/push-payload-call.sample.json', 'schemas/v0.1/push-payload.json'],
    ['tests/call.sample.json', 'schemas/v0.1/call.json'],
    ['tests/call-direct.sample.json', 'schemas/v0.1/call.json'],
    ['tests/call-call-limit-1.sample.json', 'schemas/v0.1/call.json'],
    ['tests/call.sample.json', 'schemas/v0.1/call-snapshot-response.json'],
    ['tests/call-snapshot-inactive.sample.json', 'schemas/v0.1/call-snapshot-response.json'],
    ['tests/call-session.sample.json', 'schemas/v0.1/call-session.json'],
    ['tests/call-description.sample.json', 'schemas/v0.1/call-description.json'],
    ['tests/call-ice.sample.json', 'schemas/v0.1/call-ice.json'],
    ['tests/call-ice-end.sample.json', 'schemas/v0.1/call-ice.json'],
    ['tests/call-participant-update-request.sample.json', 'schemas/v0.1/call-participant-update-request.json'],
    ['tests/call-move-request.sample.json', 'schemas/v0.1/call-move-request.json'],
    ['tests/ws-call-join.sample.json', 'schemas/v0.1/ws/call-join.json'],
    ['tests/ws-call-join-direct.sample.json', 'schemas/v0.1/ws/call-join.json'],
    ['tests/ws-call-join-resume.sample.json', 'schemas/v0.1/ws/call-join.json'],
    ['tests/ws-call-leave.sample.json', 'schemas/v0.1/ws/call-leave.json'],
    ['tests/ws-call-decline.sample.json', 'schemas/v0.1/ws/call-decline.json'],
    ['tests/ws-call-update.sample.json', 'schemas/v0.1/ws/call-update.json'],
    ['tests/ws-call-signal.sample.json', 'schemas/v0.1/ws/call-signal.json'],
    ['tests/ws-call-signal-ice.sample.json', 'schemas/v0.1/ws/call-signal.json'],
    ['tests/ws-call-signal-event.sample.json', 'schemas/v0.1/ws/call-signal-event.json'],
    ['tests/ws-call-signal-event-sfu.sample.json', 'schemas/v0.1/ws/call-signal-event.json'],
    ['tests/ws-call-joined.sample.json', 'schemas/v0.1/ws/call-joined.json'],
    ['tests/ws-call-moved.sample.json', 'schemas/v0.1/ws/call-moved.json'],
    ['tests/ws-call-left.sample.json', 'schemas/v0.1/ws/call-left.json'],
    ['tests/ws-call-declined.sample.json', 'schemas/v0.1/ws/call-declined.json'],
    ['tests/ws-call-updated.sample.json', 'schemas/v0.1/ws/call-updated.json'],
    ['tests/ws-call-ring.sample.json', 'schemas/v0.1/ws/call-ring.json'],
    ['tests/ws-call-started.sample.json', 'schemas/v0.1/ws/call-started.json'],
    ['tests/ws-call-participant.sample.json', 'schemas/v0.1/ws/call-participant.json'],
    ['tests/ws-call-participant-moved.sample.json', 'schemas/v0.1/ws/call-participant.json'],
    ['tests/ws-call-participant-resumed.sample.json', 'schemas/v0.1/ws/call-participant.json'],
    ['tests/ws-call-ended.sample.json', 'schemas/v0.1/ws/call-ended.json'],
    ['tests/ws-call-ended-missed.sample.json', 'schemas/v0.1/ws/call-ended.json'],

    // WebSocket realtime messaging (v0.1)
    ['tests/ws-auth-challenge.sample.json', 'schemas/v0.1/ws/auth-challenge.json'],
    ['tests/ws-authenticate.sample.json', 'schemas/v0.1/ws/authenticate.json'],
    ['tests/ws-authenticated.sample.json', 'schemas/v0.1/ws/authenticated.json'],
    ['tests/ws-subscribe.sample.json', 'schemas/v0.1/ws/subscribe.json'],
    ['tests/ws-unsubscribe.sample.json', 'schemas/v0.1/ws/unsubscribe.json'],
    ['tests/ws-subscribed.sample.json', 'schemas/v0.1/ws/subscribed.json'],
    ['tests/ws-subscribed-truncated.sample.json', 'schemas/v0.1/ws/subscribed.json'],
    ['tests/ws-unsubscribed.sample.json', 'schemas/v0.1/ws/unsubscribed.json'],
    ['tests/ws-unsubscribed-revoked.sample.json', 'schemas/v0.1/ws/unsubscribed.json'],
    ['tests/ws-message-create.sample.json', 'schemas/v0.1/ws/message-create.json'],
    ['tests/ws-message-update.sample.json', 'schemas/v0.1/ws/message-update.json'],
    ['tests/ws-message-update-article.sample.json', 'schemas/v0.1/ws/message-update.json'],
    ['tests/ws-message-delete.sample.json', 'schemas/v0.1/ws/message-delete.json'],
    ['tests/ws-message-created.sample.json', 'schemas/v0.1/ws/message-created.json'],
    ['tests/ws-message-updated.sample.json', 'schemas/v0.1/ws/message-updated.json'],
    ['tests/ws-message-deleted.sample.json', 'schemas/v0.1/ws/message-deleted.json'],
    ['tests/ws-typing-start.sample.json', 'schemas/v0.1/ws/typing-start.json'],
    ['tests/ws-typing-stop.sample.json', 'schemas/v0.1/ws/typing-stop.json'],
    ['tests/ws-channel-typing.sample.json', 'schemas/v0.1/ws/channel-typing.json'],
    ['tests/ws-reaction-add.sample.json', 'schemas/v0.1/ws/reaction-add.json'],
    ['tests/ws-reaction-remove.sample.json', 'schemas/v0.1/ws/reaction-remove.json'],
    ['tests/ws-reaction-added.sample.json', 'schemas/v0.1/ws/reaction-added.json'],
    ['tests/ws-reaction-removed.sample.json', 'schemas/v0.1/ws/reaction-removed.json'],
    ['tests/ws-presence-subscribe.sample.json', 'schemas/v0.1/ws/presence-subscribe.json'],
    ['tests/ws-presence-unsubscribe.sample.json', 'schemas/v0.1/ws/presence-unsubscribe.json'],
    ['tests/ws-presence-subscribed.sample.json', 'schemas/v0.1/ws/presence-subscribed.json'],
    ['tests/ws-presence-unsubscribed.sample.json', 'schemas/v0.1/ws/presence-unsubscribed.json'],
    ['tests/ws-presence-set.sample.json', 'schemas/v0.1/ws/presence-set.json'],
    ['tests/ws-presence-update.sample.json', 'schemas/v0.1/ws/presence-update.json'],
    ['tests/ws-ping.sample.json', 'schemas/v0.1/ws/ping.json'],
    ['tests/ws-pong.sample.json', 'schemas/v0.1/ws/pong.json'],
    ['tests/ws-error.sample.json', 'schemas/v0.1/ws/error.json'],
    // §7.1 partial subscribe: the refused channel ids ride in details.channels.
    ['tests/ws-error-subscribe-partial.sample.json', 'schemas/v0.1/ws/error.json'],
    // §7.1 envelope: a command's `ts` is optional and its value ignored.
    ['tests/ws-command-ts-ignored.sample.json', 'schemas/v0.1/ws/typing-stop.json'],

    // Authentication & Device Keys
    ['tests/auth-registration-request.sample.json', 'schemas/v0.1/auth-registration-request.json'],
    ['tests/auth-login-request.sample.json', 'schemas/v0.1/auth-login-request.json'],
    ['tests/auth-bootstrap-response.sample.json', 'schemas/v0.1/auth-bootstrap-response.json'],
    ['tests/auth-recover-request.sample.json', 'schemas/v0.1/auth-recover-request.json'],
    ['tests/auth-recover-confirm-request.sample.json', 'schemas/v0.1/auth-recover-confirm-request.json'],
    ['tests/device-key-registration.sample.json', 'schemas/v0.1/device-key-registration.json'],
    ['tests/device-key-response.sample.json', 'schemas/v0.1/device-key-response.json'],
    ['tests/user-keys-response.sample.json', 'schemas/v0.1/user-keys-response.json'],
    ['tests/device-keys-response.sample.json', 'schemas/v0.1/device-keys-response.json'],
    ['tests/notifications-endpoints-response.sample.json', 'schemas/v0.1/notifications-endpoints-response.json'],
    ['tests/guest-claim-request.sample.json', 'schemas/v0.1/guest-claim-request.json'],
    ['tests/notification.sample.json', 'schemas/v0.1/notification.json'],
    ['tests/notifications-response.sample.json', 'schemas/v0.1/notifications-response.json'],
    ['tests/notifications-mark-request.sample.json', 'schemas/v0.1/notifications-mark-request.json'],
    ['tests/notifications-mark-request.empty.sample.json', 'schemas/v0.1/notifications-mark-request.json'],
    ['tests/notifications-mark-response.sample.json', 'schemas/v0.1/notifications-mark-response.json'],
    ['tests/notification-setting.sample.json', 'schemas/v0.1/notification-setting.json'],
    ['tests/notification-settings-response.sample.json', 'schemas/v0.1/notification-settings-response.json'],
    ['tests/push-subscribe-request.sample.json', 'schemas/v0.1/push-subscribe-request.json'],
    ['tests/push-public-key-response.sample.json', 'schemas/v0.1/push-public-key-response.json'],
    ['tests/push-payload.sample.json', 'schemas/v0.1/push-payload.json'],
    ['tests/guest-upgrade-response.sample.json', 'schemas/v0.1/guest-upgrade-response.json'],
    ['tests/ws-member-updated.sample.json', 'schemas/v0.1/ws/member-updated.json'],
    ['tests/ws-notification-created.sample.json', 'schemas/v0.1/ws/notification-created.json'],
    ['tests/read-markers-response.sample.json', 'schemas/v0.1/read-markers-response.json'],
    ['tests/read-markers-update-request.sample.json', 'schemas/v0.1/read-markers-update-request.json'],
    ['tests/ws-read-updated.sample.json', 'schemas/v0.1/ws/read-updated.json'],
    ['tests/dm-conversation-pointer-request.sample.json', 'schemas/v0.1/dm-conversation-pointer-request.json'],
    ['tests/ws-dm-conversation.sample.json', 'schemas/v0.1/ws/dm-conversation.json']
  ];

  for (const [samplePath, schemaPath] of cases) {
    const schema = await loadJson(schemaPath);
    const validate = ajv.getSchema(schema.$id) ?? (await ajv.compileAsync(schema));
    const sample = await loadJson(samplePath);
    const ok = validate(sample);

    if (!ok) {
      console.error(`Validation failed: ${samplePath} against ${schemaPath}`);
      console.error(validate.errors);
      process.exitCode = 1;
      continue;
    }

    console.log(`OK: ${path.basename(samplePath)} validates against ${path.basename(schemaPath)}`);
  }

  // Samples a schema MUST reject: each pins a rule the spec states as
  // normative, so loosening the schema fails the suite.
  const rejectCases = [
    // §9.6: only a call channel carries a call summary,
    ['tests/channel.text-with-call.invalid.json', 'schemas/v0.1/channel.json'],
    // §9.3: a call.join names a channel or a dmId, never both,
    ['tests/ws-call-join.both-targets.invalid.json', 'schemas/v0.1/ws/call-join.json'],
    // §9.5: deafened implies muted,
    ['tests/ws-call-join.deafened-unmuted.invalid.json', 'schemas/v0.1/ws/call-join.json'],
    ['tests/ws-call-update.deafened-unmuted.invalid.json', 'schemas/v0.1/ws/call-update.json'],
    // §9.4: every offer and answer labels its tracks,
    ['tests/ws-call-signal.offer-no-tracks.invalid.json', 'schemas/v0.1/ws/call-signal.json'],
    // and its description type matches its kind,
    ['tests/ws-call-signal.kind-mismatch.invalid.json', 'schemas/v0.1/ws/call-signal.json'],
    // §9.8: a participant that left carries a reason,
    ['tests/ws-call-participant.left-no-reason.invalid.json', 'schemas/v0.1/ws/call-participant.json'],
    // §9.3: only an `updated` marks a resume,
    ['tests/ws-call-participant.resumed-joined.invalid.json', 'schemas/v0.1/ws/call-participant.json'],
    // §9.2: only a direct call rings,
    ['tests/call.channel-ringing.invalid.json', 'schemas/v0.1/call.json'],
    // §9.6: a moderation request changes something.
    ['tests/call-participant-update-request.empty.invalid.json', 'schemas/v0.1/call-participant-update-request.json'],
    // §6.4 / §7.5: `offline` is connection-derived, never settable.
    ['tests/presence-update-request.offline.invalid.json', 'schemas/v0.1/presence-update-request.json'],
    // §7.1 envelope: `ts` is required on server→client events,
    ['tests/ws-subscribed.no-ts.invalid.json', 'schemas/v0.1/ws/subscribed.json'],
    // §7.1 Truncation: `truncated` is omitted, never empty, and names each channel once,
    ['tests/ws-subscribed.empty-truncated.invalid.json', 'schemas/v0.1/ws/subscribed.json'],
    ['tests/ws-subscribed.duplicate-truncated.invalid.json', 'schemas/v0.1/ws/subscribed.json'],
    // `id` on every command,
    ['tests/ws-subscribe.no-id.invalid.json', 'schemas/v0.1/ws/subscribe.json'],
    // and `data` is always an object.
    ['tests/ws-ping.data-not-object.invalid.json', 'schemas/v0.1/ws/ping.json'],
    // §4.3.2: `public_key` is the raw 32-byte key, not a DER SubjectPublicKeyInfo.
    ['tests/device-key-registration.spki.invalid.json', 'schemas/v0.1/device-key-registration.json'],
    // §7.1: a reaction `image` is an https URL.
    ['tests/push-payload.long-body.invalid.json', 'schemas/v0.1/push-payload.json'],
    ['tests/reaction-put-request.http-image.invalid.json', 'schemas/v0.1/reaction-put-request.json'],
    // §5.5: a group's `avatar` is an https URL.
    ['tests/group-update-request.http-avatar.invalid.json', 'schemas/v0.1/group-update-request.json'],
    // §7.1: an add's `key` is never `.` or `..`.
    ['tests/ws-reaction-add.dot-key.invalid.json', 'schemas/v0.1/ws/reaction-add.json'],
    ['tests/ws-reaction-add.dot-dot-key.invalid.json', 'schemas/v0.1/ws/reaction-add.json'],
    // §5.7: a join body's `message` is a string, never null.
    ['tests/join-create-request.null-message.invalid.json', 'schemas/v0.1/join-create-request.json'],
    // §10.1: `ids` is an array of strings, never null.
    ['tests/notifications-mark-request.null-ids.invalid.json', 'schemas/v0.1/notifications-mark-request.json'],
    ['tests/notifications-mark-request.non-string-id.invalid.json', 'schemas/v0.1/notifications-mark-request.json'],
    // A DM reference must be a reply (§7.4).
    ['tests/dm-message-create-request.reference-not-reply.invalid.json', 'schemas/v0.1/dm-message-create-request.json'],
    // §7.1/§7.4: a dm.reaction names its reaction: the Reaction on added, key and author on removed.
    ['tests/ws-dm-reaction.added-no-reaction.invalid.json', 'schemas/v0.1/ws/dm-reaction.json'],
    ['tests/ws-dm-reaction.removed-no-author.invalid.json', 'schemas/v0.1/ws/dm-reaction.json'],
    // §5.5, §9.6: callLimit is a positive integer or null.
    ['tests/channel-update-request.zero-call-limit.invalid.json', 'schemas/v0.1/channel-update-request.json'],
    // §6.7: a federation contact event's `action` is request, accept or remove, and it names `to`.
    ['tests/contact-event.unknown-action.invalid.json', 'schemas/v0.1/contact-event.json'],
    ['tests/contact-event.no-to.invalid.json', 'schemas/v0.1/contact-event.json'],
    // §6.9: DM settings are a full replace with a closed set of values, and consent is one of three states.
    ['tests/dm-settings-update-request.missing-others.invalid.json', 'schemas/v0.1/dm-settings-update-request.json'],
    ['tests/dm-settings-update-request.public.invalid.json', 'schemas/v0.1/dm-settings-update-request.json'],
    ['tests/dm-conversation.unknown-consent.invalid.json', 'schemas/v0.1/dm-conversation.json'],
    // §6.8: a Block names the blocked actor.
    ['tests/block.no-user.invalid.json', 'schemas/v0.1/block.json'],
    // §4.1.3: a recovery handle is never rewritten, so one that fails §2.2.1 is a 400,
    ['tests/auth-recover-request.uppercase-handle.invalid.json', 'schemas/v0.1/auth-recover-request.json'],
    // and so is an actor in place of a bare handle,
    ['tests/auth-recover-request.actor-handle.invalid.json', 'schemas/v0.1/auth-recover-request.json'],
    // and a confirm carries its token.
    ['tests/auth-recover-confirm-request.no-token.invalid.json', 'schemas/v0.1/auth-recover-confirm-request.json']
  ];

  for (const [samplePath, schemaPath] of rejectCases) {
    const schema = await loadJson(schemaPath);
    const validate = ajv.getSchema(schema.$id) ?? (await ajv.compileAsync(schema));
    const sample = await loadJson(samplePath);

    if (validate(sample)) {
      console.error(`Expected rejection: ${samplePath} unexpectedly validates against ${schemaPath}`);
      process.exitCode = 1;
      continue;
    }

    console.log(`OK: ${path.basename(samplePath)} is rejected by ${path.basename(schemaPath)}`);
  }

  // §4.3.2: an unusable published key is ignored on its own. A keys response
  // or discovery document carrying, beside a good key, a key that does not
  // decode to 32 bytes and a key of an algorithm v0.1 does not define stays
  // schema-valid, so tightening these schemas back fails the suite. Derived
  // from the existing samples, so no extra sample file is needed.
  const unusableKeys = [
    {
      key_id: 'dk_short',
      algorithm: 'Ed25519',
      // 33 bytes, base64: not a raw Ed25519 key.
      public_key: 'AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8g',
      created_at: '2026-01-11T09:30:00Z'
    },
    {
      key_id: 'dk_future',
      algorithm: 'Ed448',
      public_key: 'not-an-ed25519-key',
      created_at: '2026-01-11T09:30:00Z'
    }
  ];
  const perKeyCases = [
    ['tests/user-keys-response.sample.json', 'schemas/v0.1/user-keys-response.json', (doc) => doc.keys],
    ['tests/provider-discovery.sample.json', 'schemas/v0.1/provider-discovery.json', (doc) => doc.provider.publicKeys]
  ];
  for (const [samplePath, schemaPath, keysOf] of perKeyCases) {
    const schema = await loadJson(schemaPath);
    const validate = ajv.getSchema(schema.$id) ?? (await ajv.compileAsync(schema));
    const doc = await loadJson(samplePath);
    keysOf(doc).push(...structuredClone(unusableKeys));
    if (!validate(doc)) {
      console.error(`Validation failed: ${samplePath} with unusable keys added against ${schemaPath}`);
      console.error(validate.errors);
      process.exitCode = 1;
      continue;
    }
    console.log(`OK: ${path.basename(samplePath)} with unusable keys added validates against ${path.basename(schemaPath)}`);
  }

  // §7.2 / §7.4: a reply's parent is (provider, id). A reference carrying a
  // canonical `provider` authority validates; a provider spelled as a URL, with
  // uppercase letters, or empty is rejected. Derived from the existing samples,
  // so no extra sample file is needed.
  const referenceCases = [
    ['tests/dm-message-create-request.sample.json', 'schemas/v0.1/dm-message-create-request.json'],
    ['tests/message-create-request.sample.json', 'schemas/v0.1/message-create-request.json']
  ];
  const goodProviders = ['a.com', 'chat.example.org:8443', 'xn--bcher-kva.example'];
  const badProviders = ['https://a.com', 'A.com', 'a.com/', '', 'a.com:'];
  for (const [samplePath, schemaPath] of referenceCases) {
    const schema = await loadJson(schemaPath);
    const validate = ajv.getSchema(schema.$id) ?? (await ajv.compileAsync(schema));
    const base = await loadJson(samplePath);
    for (const provider of goodProviders) {
      const doc = { ...structuredClone(base), reference: { type: 'reply', id: 'msg_1', provider } };
      if (!validate(doc)) {
        console.error(`Validation failed: ${samplePath} with reference.provider ${JSON.stringify(provider)} against ${schemaPath}`);
        console.error(validate.errors);
        process.exitCode = 1;
        continue;
      }
      console.log(`OK: ${path.basename(samplePath)} with reference.provider ${JSON.stringify(provider)} validates against ${path.basename(schemaPath)}`);
    }
    for (const provider of badProviders) {
      const doc = { ...structuredClone(base), reference: { type: 'reply', id: 'msg_1', provider } };
      if (validate(doc)) {
        console.error(`Expected rejection: ${samplePath} with reference.provider ${JSON.stringify(provider)} unexpectedly validates against ${schemaPath}`);
        process.exitCode = 1;
        continue;
      }
      console.log(`OK: ${path.basename(samplePath)} with reference.provider ${JSON.stringify(provider)} is rejected by ${path.basename(schemaPath)}`);
    }
  }

  // §7.2: channel history and replies hold messages only. A page carrying a
  // Reaction (built from tests/reaction.sample.json) beside its message MUST
  // be rejected, so widening TimelineItem back to a union fails the suite.
  {
    const schemaPath = 'schemas/v0.1/messages-page.json';
    const schema = await loadJson(schemaPath);
    const validate = ajv.getSchema(schema.$id) ?? (await ajv.compileAsync(schema));
    const page = await loadJson('tests/messages-page.sample.json');
    page.items.push(await loadJson('tests/reaction.sample.json'));
    if (validate(page)) {
      console.error(`Expected rejection: messages-page.sample.json with a Reaction item unexpectedly validates against ${schemaPath}`);
      process.exitCode = 1;
    } else {
      console.log('OK: messages-page.sample.json with a Reaction item is rejected by messages-page.json');
    }
  }

  // §5.6: an invite token is a bearer secret. The creation response MUST
  // carry it; any other Invite may omit it. Built from tests/invite.sample.json,
  // so no extra sample file is needed.
  {
    const inviteSchema = await loadJson('schemas/v0.1/invite.json');
    const validateInvite = ajv.getSchema(inviteSchema.$id) ?? (await ajv.compileAsync(inviteSchema));
    const createSchema = await loadJson('schemas/v0.1/invite-create-response.json');
    const validateCreated = ajv.getSchema(createSchema.$id) ?? (await ajv.compileAsync(createSchema));
    const invite = await loadJson('tests/invite.sample.json');
    const { token: _token, ...tokenless } = invite;

    if (!validateCreated(invite)) {
      console.error('Validation failed: invite.sample.json against invite-create-response.json');
      console.error(validateCreated.errors);
      process.exitCode = 1;
    } else {
      console.log('OK: invite.sample.json validates against invite-create-response.json');
    }
    if (!validateInvite(tokenless)) {
      console.error('Validation failed: invite.sample.json without token against invite.json');
      console.error(validateInvite.errors);
      process.exitCode = 1;
    } else {
      console.log('OK: invite.sample.json without token validates against invite.json');
    }
    if (validateCreated(tokenless)) {
      console.error('Expected rejection: invite.sample.json without token unexpectedly validates against invite-create-response.json');
      process.exitCode = 1;
    } else {
      console.log('OK: invite.sample.json without token is rejected by invite-create-response.json');
    }
  }

  // The request-signing vector (§4.4.3) signs a POST that creates a channel
  // message (§7.1); its body must be a valid message-create request.
  const vector = await loadJson('tests/signing-vector.json');
  const createSchema = await loadJson('schemas/v0.1/message-create-request.json');
  const validateCreate = ajv.getSchema(createSchema.$id) ?? (await ajv.compileAsync(createSchema));
  if (!validateCreate(JSON.parse(vector.request.body))) {
    console.error('Validation failed: signing-vector.json request.body against message-create-request.json');
    console.error(validateCreate.errors);
    process.exitCode = 1;
  } else {
    console.log('OK: signing-vector.json request.body validates against message-create-request.json');
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
